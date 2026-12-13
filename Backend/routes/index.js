const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const User = require("../models/User");
const Property = require("../models/Property");
const Booking = require("../models/Booking");
const Coupon = require("../models/Coupon");
const RewardTransaction = require("../models/RewardTransaction");
const Review = require("../models/Review");
const auth = require("../middleware/auth");
const { sendMail } = require("../services/mailer");
const { getCloudinary } = require("../services/cloudinary");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) return cb(new Error("Only image files are allowed"));
    cb(null, true);
} });
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const publicUser = (user) => ({ id: user._id, name: user.name, email: user.email, role: user.role, phone: user.phone, address: user.address, avatar: user.avatar?.url || "", emailVerified: user.emailVerified, createdAt: user.createdAt });
const makeToken = (user) => jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
const hashOtp = (otp) => crypto.createHash("sha256").update(otp).digest("hex");
const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || "");
const parseDateOnly = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
};
const getNights = (checkIn, checkOut) => Math.round((checkOut - checkIn) / 86400000);
const releaseReservation = (booking) => Property.updateOne(
    { _id: booking.property },
    { $pull: { reservations: { bookingId: booking._id } } }
);
const releaseBookingCoupon = (booking) => Coupon.updateMany(
    { reservedBooking: booking._id, usedAt: null },
    { $set: { reservedBooking: null } }
);
async function expirePendingBookings(filter) {
    const expired = await Booking.find({ ...filter, status: "requested", requestExpiresAt: { $lte: new Date() } }).select("_id property");
    if (!expired.length) return;
    await Promise.all(expired.map(async (booking) => {
        const result = await Booking.updateOne({ _id: booking._id, status: "requested", requestExpiresAt: { $lte: new Date() } }, { $set: { status: "expired" } });
        if (result.modifiedCount) await Promise.all([releaseReservation(booking), releaseBookingCoupon(booking)]);
    }));
}
const activeBookingFilter = (extra = {}) => ({
    ...extra,
    $or: [
        { status: "confirmed" },
        { status: "requested", requestExpiresAt: { $gt: new Date() } }
    ]
});
async function optionalAuth(req, res, next) {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) return next();
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        req.user = await User.findById(payload.sub);
        if (!req.user) return res.status(401).json({ message: "Account no longer exists" });
        next();
    } catch (_error) {
        return res.status(401).json({ message: "Invalid or expired session" });
    }
}
async function issueCoupon({ userId, campaign, prefix, discountType, discountValue, minimumSpend = 0 }) {
    const existing = await Coupon.findOne({ user: userId, campaign });
    if (existing) return existing;
    for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
            return await Coupon.create({
                user: userId,
                campaign,
                code: `${prefix}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
                discountType,
                discountValue,
                minimumSpend,
                expiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000)
            });
        } catch (error) {
            if (error.code === 11000) {
                const campaignCoupon = await Coupon.findOne({ user: userId, campaign });
                if (campaignCoupon) return campaignCoupon;
                continue;
            }
            throw error;
        }
    }
    throw new Error("Could not generate coupon code");
}
async function buildBookingQuote({ property, nights, adults, children, infants, addOnIds = [], couponCode, userId }) {
    const guestCount = adults + children + infants;
    const uniqueAddOnIds = [...new Set(addOnIds.map(String))];
    const selected = uniqueAddOnIds.map((id) => property.addOns.id(id)).filter(Boolean);
    if (selected.length !== uniqueAddOnIds.length) {
        const error = new Error("One or more selected add-ons are no longer available"); error.status = 400; throw error;
    }
    const selectedAddOns = selected.map((addOn) => {
        const quantity = addOn.billingUnit === "per_night" ? nights : addOn.billingUnit === "per_guest_per_night" ? guestCount * nights : 1;
        return { name: addOn.name, description: addOn.description, billingUnit: addOn.billingUnit, quantity, unitPrice: addOn.price, total: quantity * addOn.price };
    });
    const nightlySubtotal = nights * property.price;
    const cleaningFee = property.cleaningFee || 0;
    const addOnsTotal = selectedAddOns.reduce((sum, item) => sum + item.total, 0);
    const beforeDiscount = nightlySubtotal + cleaningFee + addOnsTotal;
    let coupon = null;
    let discount = 0;
    if (couponCode) {
        if (!userId) { const error = new Error("Sign in to use a coupon"); error.status = 401; throw error; }
        coupon = await Coupon.findOne({ user: userId, code: String(couponCode).trim().toUpperCase(), usedAt: null, reservedBooking: null, expiresAt: { $gt: new Date() } });
        if (!coupon) { const error = new Error("This coupon is invalid, expired, or already in use"); error.status = 400; throw error; }
        if (beforeDiscount < coupon.minimumSpend) { const error = new Error(`This coupon requires a minimum booking total of ₹${coupon.minimumSpend}`); error.status = 400; throw error; }
        discount = Math.min(beforeDiscount, coupon.discountType === "percent" ? Math.floor(beforeDiscount * coupon.discountValue / 100) : coupon.discountValue);
    }
    return {
        guestCount,
        selectedAddOns,
        coupon,
        pricing: { nights, nightlyRate: property.price, subtotal: nightlySubtotal, cleaningFee, addOnsTotal, discount, total: beforeDiscount - discount, currency: "INR" }
    };
}

router.get("/", (_req, res) => res.json({ name: "Heavenly Stays API", status: "ok" }));
router.get("/health", (_req, res) => res.json({ status: "ok" }));

// Signup, verification OTP, resend OTP and password based signin.
router.post("/api/auth/signup", asyncRoute(async (req, res) => {
    const { email, password, role, name = "" } = req.body;
    if (!validEmail(email) || !password || password.length < 8 || !["guest", "host"].includes(role)) return res.status(400).json({ message: "Provide a valid email, a password of at least 8 characters, and a guest or host role" });
    const normalizedEmail = email.trim().toLowerCase();
    let user = await User.findOne({ email: normalizedEmail }).select("+password");
    if (user?.emailVerified) return res.status(409).json({ message: "An account with this email already exists" });
    if (!user) user = new User({ email: normalizedEmail });
    user.name = name.trim();
    user.role = role;
    user.password = await bcrypt.hash(password, 12);
    const otp = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
    user.otpHash = hashOtp(otp);
    user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();
    await sendMail({ to: user.email, subject: "Verify your Heavenly Stays account", text: `Your verification code is ${otp}. It expires in 10 minutes.`, html: `<p>Your Heavenly Stays verification code is <strong>${otp}</strong>.</p><p>It expires in 10 minutes.</p>` });
    res.status(201).json({ message: "Verification code sent to your email" });
}));

router.post("/api/auth/verify-otp", asyncRoute(async (req, res) => {
    const email = (req.body.email || "").trim().toLowerCase();
    const { otp } = req.body;
    const user = await User.findOne({ email }).select("+otpHash +otpExpiresAt +password");
    if (!user || !user.otpHash || !user.otpExpiresAt || user.otpExpiresAt < new Date() || !crypto.timingSafeEqual(Buffer.from(hashOtp(String(otp || ""))), Buffer.from(user.otpHash))) return res.status(400).json({ message: "Invalid or expired verification code" });
    user.emailVerified = true;
    user.otpHash = undefined;
    user.otpExpiresAt = undefined;
    await user.save();
    await issueCoupon({ userId: user._id, campaign: "joining", prefix: "WELCOME", discountType: "percent", discountValue: 10 });
    await sendMail({ to: email, subject: "Welcome to Heavenly Stays", text: `Welcome${user.name ? `, ${user.name}` : ""}! Your account is ready.` }).catch((error) => console.warn("Welcome email could not be sent:", error.message));
    res.json({ token: makeToken(user), user: publicUser(user) });
}));

router.post("/api/auth/resend-otp", asyncRoute(async (req, res) => {
    const email = (req.body.email || "").trim().toLowerCase();
    const user = await User.findOne({ email }).select("+otpHash +otpExpiresAt");
    if (!user || user.emailVerified) return res.status(400).json({ message: "No account awaiting verification was found" });
    const otp = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
    user.otpHash = hashOtp(otp);
    user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();
    await sendMail({ to: email, subject: "Your Heavenly Stays verification code", text: `Your verification code is ${otp}. It expires in 10 minutes.` });
    res.json({ message: "A new verification code has been sent" });
}));

router.post("/api/auth/signin", asyncRoute(async (req, res) => {
    const email = (req.body.email || "").trim().toLowerCase();
    const user = await User.findOne({ email }).select("+password");
    if (!user || !user.password || !(await bcrypt.compare(req.body.password || "", user.password))) return res.status(401).json({ message: "Invalid email or password" });
    if (!user.emailVerified) return res.status(403).json({ message: "Verify your email before signing in", code: "EMAIL_NOT_VERIFIED" });
    user.lastLoginAt = new Date();
    await user.save();
    await sendMail({ to: email, subject: "New sign in to Heavenly Stays", text: `A sign in to your account occurred at ${user.lastLoginAt.toISOString()}. If this was not you, change your password.` }).catch((error) => console.warn("Sign-in alert email could not be sent:", error.message));
    res.json({ token: makeToken(user), user: publicUser(user) });
}));

router.get("/api/auth/me", auth, asyncRoute(async (req, res) => res.json({ user: publicUser(req.user) })));
router.get("/api/coupons/mine", auth, asyncRoute(async (req, res) => {
    await issueCoupon({ userId: req.user._id, campaign: "joining", prefix: "WELCOME", discountType: "percent", discountValue: 10 });
    const coupons = await Coupon.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ coupons, rewardPoints: req.user.rewardPoints || 0, pointValueInINR: 1 });
}));

router.get("/api/profile", auth, asyncRoute(async (req, res) => res.json({ user: publicUser(req.user) })));
router.patch("/api/profile", auth, asyncRoute(async (req, res) => {
    const allowed = ["name", "phone", "address", "role"];
    for (const key of allowed) if (req.body[key] !== undefined) req.user[key] = req.body[key];
    if (!["guest", "host"].includes(req.user.role)) return res.status(400).json({ message: "Role must be guest or host" });
    await req.user.save();
    res.json({ user: publicUser(req.user) });
}));
router.post("/api/profile/photo", auth, upload.single("photo"), asyncRoute(async (req, res) => {
    if (!req.file) return res.status(400).json({ message: "Choose an image to upload" });
    const cloud = getCloudinary();
    const result = await new Promise((resolve, reject) => {
        const stream = cloud.uploader.upload_stream({ folder: "heavenly-stays/profiles", resource_type: "image" }, (error, value) => error ? reject(error) : resolve(value));
        stream.end(req.file.buffer);
    });
    if (req.user.avatar?.publicId) await cloud.uploader.destroy(req.user.avatar.publicId).catch(() => {});
    req.user.avatar = { url: result.secure_url, publicId: result.public_id };
    await req.user.save();
    res.json({ user: publicUser(req.user) });
}));

router.get("/api/properties", asyncRoute(async (req, res) => {
    const filter = { active: true };
    if (req.query.search) {
        const search = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.$or = [{ title: new RegExp(search, "i") }, { location: new RegExp(search, "i") }, { city: new RegExp(search, "i") }, { state: new RegExp(search, "i") }];
    }
    const properties = await Property.find(filter).select("-reservations").populate("host", "name avatar").sort({ createdAt: -1 });
    res.json({ properties });
}));
router.get("/api/properties/mine", auth, asyncRoute(async (req, res) => res.json({ properties: await Property.find({ host: req.user._id }).select("-reservations").sort({ createdAt: -1 }) })));
router.get("/api/properties/:id", asyncRoute(async (req, res) => {
    const property = await Property.findOne({ _id: req.params.id, active: true }).select("-reservations").populate("host", "name avatar createdAt");
    if (!property) return res.status(404).json({ message: "Stay not found" });
    const [reviewSummary, reviews] = await Promise.all([
        Review.aggregate([{ $match: { property: property._id } }, { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } }]),
        Review.find({ property: property._id }).populate("guest", "name avatar").sort({ createdAt: -1 }).limit(20)
    ]);
    res.json({ property, reviewSummary: reviewSummary[0] || { average: 0, count: 0 }, reviews });
}));
router.get("/api/properties/:id/reviews", asyncRoute(async (req, res) => {
    const reviews = await Review.find({ property: req.params.id }).populate("guest", "name avatar").sort({ createdAt: -1 });
    res.json({ reviews });
}));
router.post("/api/properties", auth, asyncRoute(async (req, res) => {
    if (req.user.role !== "host") return res.status(403).json({ message: "Switch to a host profile to publish a listing" });
    const { title, description, price, capacity } = req.body;
    const state = String(req.body.state || "").trim();
    const city = String(req.body.city || "").trim();
    const location = state && city ? `${city}, ${state}` : String(req.body.location || "").trim();
    if (!title || !description || !location || !Number.isFinite(Number(price)) || Number(price) < 0 || !Number.isInteger(Number(capacity)) || Number(capacity) < 1) return res.status(400).json({ message: "Title, description, location, valid nightly price, and guest capacity are required" });
    const cleaningFee = Number(req.body.cleaningFee || 0);
    if (!Number.isFinite(cleaningFee) || cleaningFee < 0) return res.status(400).json({ message: "Cleaning fee must be zero or greater" });
    const property = await Property.create({ host: req.user._id, title, description, location, state, city, price: Number(price), cleaningFee, capacity: Number(capacity), type: req.body.type || "Stay", amenities: Array.isArray(req.body.amenities) ? req.body.amenities : [], addOns: Array.isArray(req.body.addOns) ? req.body.addOns : [] });
    res.status(201).json({ property });
}));
router.patch("/api/properties/:id", auth, asyncRoute(async (req, res) => {
    const property = await Property.findOne({ _id: req.params.id, host: req.user._id });
    if (!property) return res.status(404).json({ message: "Listing not found" });
    const fields = ["title", "description", "location", "state", "city", "price", "cleaningFee", "capacity", "type", "amenities", "addOns", "active"];
    for (const field of fields) if (req.body[field] !== undefined) property[field] = req.body[field];
    if (req.body.state !== undefined || req.body.city !== undefined) property.location = `${property.city}, ${property.state}`;
    await property.save();
    res.json({ property });
}));
router.post("/api/properties/:id/images", auth, upload.array("photos", 10), asyncRoute(async (req, res) => {
    if (req.user.role !== "host") return res.status(403).json({ message: "Switch to a host profile to manage listing photos" });
    const property = await Property.findOne({ _id: req.params.id, host: req.user._id });
    if (!property) return res.status(404).json({ message: "Listing not found" });
    if (!req.files?.length) return res.status(400).json({ message: "Select at least one image to upload" });
    if (property.images.length + req.files.length > 10) return res.status(400).json({ message: "A listing can have up to 10 images" });
    const cloud = getCloudinary();
    const uploaded = [];
    for (const file of req.files) {
        const image = await new Promise((resolve, reject) => {
            const stream = cloud.uploader.upload_stream({ folder: "heavenly-stays/properties", resource_type: "image" }, (error, result) => error ? reject(error) : resolve(result));
            stream.end(file.buffer);
        });
        uploaded.push({ url: image.secure_url, publicId: image.public_id });
    }
    property.images.push(...uploaded);
    await property.save();
    res.json({ property });
}));
router.delete("/api/properties/:id/images", auth, asyncRoute(async (req, res) => {
    if (req.user.role !== "host") return res.status(403).json({ message: "Switch to a host profile to manage listing photos" });
    const property = await Property.findOne({ _id: req.params.id, host: req.user._id });
    if (!property) return res.status(404).json({ message: "Listing not found" });
    const image = property.images.find((item) => item.publicId === req.body.publicId);
    if (!image) return res.status(404).json({ message: "Listing image not found" });
    property.images = property.images.filter((item) => item.publicId !== req.body.publicId);
    await property.save();
    await getCloudinary().uploader.destroy(image.publicId).catch((error) => console.warn("Could not remove Cloudinary listing image:", error.message));
    res.json({ property });
}));
router.delete("/api/properties/:id", auth, asyncRoute(async (req, res) => {
    const property = await Property.findOneAndUpdate({ _id: req.params.id, host: req.user._id }, { active: false }, { new: true });
    if (!property) return res.status(404).json({ message: "Listing not found" });
    res.json({ message: "Listing unpublished", property });
}));

router.get("/api/properties/:id/availability", optionalAuth, asyncRoute(async (req, res) => {
    const start = parseDateOnly(req.query.checkIn);
    const end = parseDateOnly(req.query.checkOut);
    const adults = Number(req.query.adults || 1);
    const children = Number(req.query.children || 0);
    const infants = Number(req.query.infants || 0);
    if (!start || !end || end <= start || !Number.isInteger(adults) || adults < 1 || !Number.isInteger(children) || children < 0 || !Number.isInteger(infants) || infants < 0) return res.status(400).json({ message: "Choose valid check-in and check-out dates and guest counts" });
    const property = await Property.findOne({ _id: req.params.id, active: true });
    if (!property) return res.status(404).json({ message: "Stay not found" });
    const today = new Date(); today.setUTCHours(0, 0, 0, 0);
    if (start < today) return res.status(400).json({ message: "Check-in must be today or a future date" });
    const guestCount = adults + children + infants;
    if (guestCount > property.capacity) return res.status(400).json({ message: `This property accommodates up to ${property.capacity} guests` });
    await expirePendingBookings({ property: property._id });
    const overlapsClaimedSlot = (property.reservations || []).some((reservation) => reservation.checkIn < end && reservation.checkOut > start);
    const overlappingBooking = await Booking.exists(activeBookingFilter({ property: property._id, checkIn: { $lt: end }, checkOut: { $gt: start } }));
    const overlapping = overlapsClaimedSlot || Boolean(overlappingBooking);
    const nights = getNights(start, end);
    const addOnIds = String(req.query.addOns || "").split(",").filter(Boolean);
    let quote;
    try {
        quote = await buildBookingQuote({ property, nights, adults, children, infants, addOnIds, couponCode: req.query.couponCode, userId: req.user?._id });
    } catch (error) {
        return res.status(error.status || 400).json({ message: error.message });
    }
    res.json({ available: !overlapping, nights, guests: guestCount, selectedAddOns: quote.selectedAddOns, coupon: quote.coupon ? { code: quote.coupon.code, discountType: quote.coupon.discountType, discountValue: quote.coupon.discountValue } : null, pricing: quote.pricing, message: overlapping ? "Those dates are no longer available. Try different dates." : "This stay is available for your selected dates." });
}));

router.post("/api/properties/:id/bookings", auth, asyncRoute(async (req, res) => {
    if (req.user.role !== "guest") return res.status(403).json({ message: "Switch to a guest profile to book a stay" });
    const start = parseDateOnly(req.body.checkIn);
    const end = parseDateOnly(req.body.checkOut);
    const adults = Number(req.body.adults ?? req.body.guests ?? 1);
    const children = Number(req.body.children || 0);
    const infants = Number(req.body.infants || 0);
    if (!start || !end || end <= start || !Number.isInteger(adults) || adults < 1 || !Number.isInteger(children) || children < 0 || !Number.isInteger(infants) || infants < 0) return res.status(400).json({ message: "Choose valid dates and guest counts" });
    const property = await Property.findOne({ _id: req.params.id, active: true });
    if (!property) return res.status(404).json({ message: "Stay not found" });
    if (property.host.equals(req.user._id)) return res.status(400).json({ message: "You cannot book your own property" });
    const guestCount = adults + children + infants;
    if (guestCount > property.capacity) return res.status(400).json({ message: `This property accommodates up to ${property.capacity} guests` });
    const today = new Date(); today.setUTCHours(0, 0, 0, 0);
    if (start < today) return res.status(400).json({ message: "Check-in must be today or a future date" });
    await expirePendingBookings({ property: property._id });
    const existing = await Booking.exists(activeBookingFilter({ property: property._id, checkIn: { $lt: end }, checkOut: { $gt: start } }));
    if (existing) return res.status(409).json({ message: "Those dates are no longer available. Try different dates." });

    const nights = getNights(start, end);
    const addOnIds = Array.isArray(req.body.addOns) ? req.body.addOns : [];
    const quote = await buildBookingQuote({ property, nights, adults, children, infants, addOnIds, couponCode: req.body.couponCode, userId: req.user._id });
    const totalPrice = quote.pricing.total;
    const booking = new Booking({
        _id: new mongoose.Types.ObjectId(), property: property._id, guest: req.user._id, host: property.host,
        checkIn: start, checkOut: end, guests: quote.guestCount, adults, children, infants,
        guestMessage: String(req.body.guestMessage || "").trim(), requestExpiresAt: null, status: "confirmed", totalPrice,
        selectedAddOns: quote.selectedAddOns,
        coupon: quote.coupon ? { code: quote.coupon.code, discountType: quote.coupon.discountType, discountValue: quote.coupon.discountValue } : undefined,
        pricing: quote.pricing
    });
    const reservation = { bookingId: booking._id, checkIn: start, checkOut: end };
    const claimed = await Property.findOneAndUpdate(
        { _id: property._id, active: true, $nor: [{ reservations: { $elemMatch: { checkIn: { $lt: end }, checkOut: { $gt: start } } } }] },
        { $push: { reservations: reservation } },
        { new: true }
    );
    if (!claimed) return res.status(409).json({ message: "Those dates were just booked by someone else. Please choose new dates." });
    let claimedCoupon = null;
    if (quote.coupon) {
        claimedCoupon = await Coupon.findOneAndUpdate({ _id: quote.coupon._id, reservedBooking: null, usedAt: null, expiresAt: { $gt: new Date() } }, { $set: { reservedBooking: booking._id } }, { new: true });
        if (!claimedCoupon) {
            await Property.updateOne({ _id: property._id }, { $pull: { reservations: { bookingId: booking._id } } });
            return res.status(409).json({ message: "That coupon was just used or reserved by another booking" });
        }
    }
    try {
        await booking.save();
    } catch (error) {
        await Property.updateOne({ _id: property._id }, { $pull: { reservations: { bookingId: booking._id } } });
        if (claimedCoupon) await Coupon.updateOne({ _id: claimedCoupon._id, reservedBooking: booking._id }, { $set: { reservedBooking: null } });
        throw error;
    }
    const populatedBooking = await booking.populate([{ path: "property", select: "-reservations" }, { path: "guest", select: "name email" }, { path: "host", select: "name email" }]);
    const dateLabel = `${start.toISOString().slice(0, 10)} to ${end.toISOString().slice(0, 10)}`;
    Promise.all([
        sendMail({ to: populatedBooking.host.email, subject: "New booking on Heavenly Stays", text: `${populatedBooking.guest.name || populatedBooking.guest.email} booked ${populatedBooking.property.title} for ${dateLabel}. Booking total: ₹${totalPrice}. Payment is arranged offline.` }),
        sendMail({ to: populatedBooking.guest.email, subject: "Your Heavenly Stays booking is confirmed", text: `Your booking for ${populatedBooking.property.title} (${dateLabel}) is confirmed. Booking total: ₹${totalPrice}. Please arrange payment with the host offline.` })
    ]).catch((error) => console.warn("Booking notification could not be sent:", error.message));
    res.status(201).json({ booking: populatedBooking });
}));

router.get("/api/bookings/mine", auth, asyncRoute(async (req, res) => {
    await expirePendingBookings({ guest: req.user._id });
    const bookings = await Booking.find({ guest: req.user._id }).populate("property", "-reservations").populate("host", "name email").sort({ checkIn: 1 });
    const reviews = await Review.find({ booking: { $in: bookings.map((booking) => booking._id) } }).select("booking");
    const reviewed = new Set(reviews.map((review) => review.booking.toString()));
    res.json({ bookings: bookings.map((booking) => ({ ...booking.toObject(), canReview: booking.paymentStatus === "paid" && booking.status !== "cancelled" && booking.checkOut <= new Date() && !reviewed.has(booking._id.toString()) })) });
}));
router.get("/api/bookings/host", auth, asyncRoute(async (req, res) => {
    if (req.user.role !== "host") return res.status(403).json({ message: "Switch to a host profile to view listing bookings" });
    await expirePendingBookings({ host: req.user._id });
    const bookings = await Booking.find({ host: req.user._id }).populate("property", "-reservations").populate("guest", "name email phone").sort({ checkIn: 1 });
    res.json({ bookings });
}));
router.patch("/api/bookings/:id/respond", auth, asyncRoute(async (req, res) => {
    if (req.user.role !== "host") return res.status(403).json({ message: "Only hosts can respond to booking requests" });
    if (!["accept", "decline"].includes(req.body.action)) return res.status(400).json({ message: "Choose accept or decline" });
    const booking = await Booking.findOne({ _id: req.params.id, host: req.user._id, status: "requested" });
    if (!booking) return res.status(404).json({ message: "Pending booking request not found" });
    if (booking.requestExpiresAt <= new Date()) {
        const expired = await Booking.findOneAndUpdate({ _id: booking._id, host: req.user._id, status: "requested", requestExpiresAt: { $lte: new Date() } }, { $set: { status: "expired" } }, { new: true });
        if (expired) await releaseReservation(expired);
        return res.status(410).json({ message: "This request expired and the dates are available again" });
    }
    if (req.body.action === "accept") {
        const conflict = await Booking.exists(activeBookingFilter({ property: booking.property, _id: { $ne: booking._id }, checkIn: { $lt: booking.checkOut }, checkOut: { $gt: booking.checkIn } }));
        if (conflict) return res.status(409).json({ message: "These dates now conflict with another booking" });
    }
    const status = req.body.action === "accept" ? "confirmed" : "declined";
    const updated = await Booking.findOneAndUpdate(
        { _id: booking._id, host: req.user._id, status: "requested", requestExpiresAt: { $gt: new Date() } },
        { $set: { status, requestExpiresAt: null, hostRespondedAt: new Date() } },
        { new: true }
    );
    if (!updated) return res.status(409).json({ message: "This request has expired or was already handled" });
    if (status === "declined") await Promise.all([releaseReservation(updated), releaseBookingCoupon(updated)]);
    const populatedBooking = await updated.populate([{ path: "property", select: "-reservations" }, { path: "guest", select: "name email" }, { path: "host", select: "name email" }]);
    await sendMail({ to: populatedBooking.guest.email, subject: `Your stay request was ${status}`, text: `The host ${status} your request for ${populatedBooking.property.title} (${populatedBooking.checkIn.toISOString().slice(0, 10)} to ${populatedBooking.checkOut.toISOString().slice(0, 10)}).` }).catch((error) => console.warn("Booking response email could not be sent:", error.message));
    res.json({ booking: populatedBooking });
}));
router.patch("/api/bookings/:id/cancel", auth, asyncRoute(async (req, res) => {
    const booking = await Booking.findOne({ _id: req.params.id, $or: [{ guest: req.user._id }, { host: req.user._id }], status: { $in: ["requested", "confirmed"] } });
    if (!booking) return res.status(404).json({ message: "Active booking not found" });
    if (booking.paymentStatus === "paid") return res.status(409).json({ message: "This booking is marked paid. Contact the host to arrange any offline refund before cancellation." });
    booking.status = "cancelled"; booking.requestExpiresAt = undefined;
    await booking.save(); await Promise.all([releaseReservation(booking), releaseBookingCoupon(booking)]);
    res.json({ booking });
}));

router.patch("/api/bookings/:id/confirm-payment", auth, asyncRoute(async (req, res) => {
    if (req.user.role !== "host") return res.status(403).json({ message: "Only hosts can confirm offline payment" });
    let booking = await Booking.findOneAndUpdate(
        { _id: req.params.id, host: req.user._id, status: "confirmed", paymentStatus: "unpaid" },
        { $set: { paymentStatus: "paid", paidAt: new Date() } },
        { new: true }
    );
    if (!booking) booking = await Booking.findOne({ _id: req.params.id, host: req.user._id, status: "confirmed", paymentStatus: "paid" });
    if (!booking) return res.status(404).json({ message: "Confirmed unpaid booking not found" });

    let reward = await RewardTransaction.findOne({ booking: booking._id });
    if (!reward) {
        const points = Math.floor(booking.totalPrice * 0.1);
        try {
            reward = await RewardTransaction.create({ user: booking.guest, booking: booking._id, paidAmount: booking.totalPrice, points });
            if (points > 0) await User.updateOne({ _id: booking.guest }, { $inc: { rewardPoints: points } });
        } catch (error) {
            if (error.code !== 11000) throw error;
            reward = await RewardTransaction.findOne({ booking: booking._id });
        }
    }
    const points = reward?.points || 0;
    booking.rewardPointsAwarded = points;
    await booking.save();
    if (booking.coupon?.code) await Coupon.updateOne({ user: booking.guest, code: booking.coupon.code, reservedBooking: booking._id, usedAt: null }, { $set: { reservedBooking: null, usedBooking: booking._id, usedAt: new Date() } });

    const paidBookingCount = await Booking.countDocuments({ guest: booking.guest, status: { $in: ["confirmed", "completed"] }, paymentStatus: "paid" });
    const issuedCoupons = [];
    if (paidBookingCount % 10 === 0) issuedCoupons.push(await issueCoupon({ userId: booking.guest, campaign: `paid-${paidBookingCount}-percent`, prefix: `STAY${paidBookingCount}`, discountType: "percent", discountValue: 10, minimumSpend: 1000 }));
    if (paidBookingCount % 25 === 0) issuedCoupons.push(await issueCoupon({ userId: booking.guest, campaign: `paid-${paidBookingCount}-fixed`, prefix: `REWARD${paidBookingCount}`, discountType: "fixed", discountValue: 2500, minimumSpend: 2500 }));

    await sendMail({ to: (await User.findById(booking.guest).select("email")).email, subject: "Payment confirmed and points added", text: `Your ₹${booking.totalPrice} offline payment was confirmed. You earned ${points} reward points. ${issuedCoupons.length ? `You also earned coupon(s): ${issuedCoupons.map((coupon) => coupon.code).join(", ")}.` : ""}` }).catch((error) => console.warn("Reward email could not be sent:", error.message));
    res.json({ booking, rewardPointsAwarded: points, paidBookingCount, coupons: issuedCoupons });
}));

router.post("/api/bookings/:id/review", auth, asyncRoute(async (req, res) => {
    if (req.user.role !== "guest") return res.status(403).json({ message: "Only guests can review a stay" });
    const booking = await Booking.findOne({ _id: req.params.id, guest: req.user._id, status: { $in: ["confirmed", "completed"] }, paymentStatus: "paid", checkOut: { $lte: new Date() } });
    if (!booking) return res.status(403).json({ message: "You can review a paid stay after checkout" });
    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || "").trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !comment) return res.status(400).json({ message: "Add a comment and a rating from 1 to 5" });
    if (await Review.exists({ booking: booking._id })) return res.status(409).json({ message: "You have already reviewed this stay" });
    let review;
    try { review = await Review.create({ property: booking.property, booking: booking._id, guest: req.user._id, rating, title: req.body.title || "", comment }); }
    catch (error) { if (error.code === 11000) return res.status(409).json({ message: "You have already reviewed this stay" }); throw error; }
    booking.status = "completed";
    await booking.save();
    res.status(201).json({ review: await review.populate("guest", "name avatar") });
}));

router.use((error, _req, res, _next) => {
    console.error(error);
    const status = error.status || (error instanceof multer.MulterError ? 400 : error.name === "ValidationError" || error.name === "CastError" ? 400 : 500);
    const message = error.status || error instanceof multer.MulterError || error.name === "ValidationError" ? error.message : "Server error";
    res.status(status).json({ message });
});

module.exports = router;
