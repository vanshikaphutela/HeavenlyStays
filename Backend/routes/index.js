const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const User = require("../models/User");
const Property = require("../models/Property");
const Booking = require("../models/Booking");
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
    const properties = await Property.find(filter).populate("host", "name avatar").sort({ createdAt: -1 });
    res.json({ properties });
}));
router.get("/api/properties/mine", auth, asyncRoute(async (req, res) => res.json({ properties: await Property.find({ host: req.user._id }).sort({ createdAt: -1 }) })));
router.post("/api/properties", auth, asyncRoute(async (req, res) => {
    if (req.user.role !== "host") return res.status(403).json({ message: "Switch to a host profile to publish a listing" });
    const { title, description, price, capacity } = req.body;
    const state = String(req.body.state || "").trim();
    const city = String(req.body.city || "").trim();
    const location = state && city ? `${city}, ${state}` : String(req.body.location || "").trim();
    if (!title || !description || !location || !Number.isFinite(Number(price)) || Number(price) < 0 || !Number.isInteger(Number(capacity)) || Number(capacity) < 1) return res.status(400).json({ message: "Title, description, location, valid nightly price, and guest capacity are required" });
    const property = await Property.create({ host: req.user._id, title, description, location, state, city, price: Number(price), capacity: Number(capacity), type: req.body.type || "Stay", amenities: Array.isArray(req.body.amenities) ? req.body.amenities : [] });
    res.status(201).json({ property });
}));
router.patch("/api/properties/:id", auth, asyncRoute(async (req, res) => {
    const property = await Property.findOne({ _id: req.params.id, host: req.user._id });
    if (!property) return res.status(404).json({ message: "Listing not found" });
    const fields = ["title", "description", "location", "state", "city", "price", "capacity", "type", "amenities", "active"];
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

router.post("/api/properties/:id/bookings", auth, asyncRoute(async (req, res) => {
    if (req.user.role !== "guest") return res.status(403).json({ message: "Switch to a guest profile to book a stay" });
    const { checkIn, checkOut, guests } = req.body;
    const start = new Date(checkIn); const end = new Date(checkOut); const count = Number(guests);
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start || !Number.isInteger(count) || count < 1) return res.status(400).json({ message: "Provide valid dates and guest count" });
    const property = await Property.findOne({ _id: req.params.id, active: true });
    if (!property) return res.status(404).json({ message: "Stay not found" });
    if (property.host.equals(req.user._id)) return res.status(400).json({ message: "You cannot book your own property" });
    if (count > property.capacity) return res.status(400).json({ message: `This property accommodates up to ${property.capacity} guests` });
    const conflict = await Booking.exists({ property: property._id, status: "confirmed", checkIn: { $lt: end }, checkOut: { $gt: start } });
    if (conflict) return res.status(409).json({ message: "The property is not available for those dates" });
    const nights = Math.ceil((end - start) / 86400000);
    const booking = await Booking.create({ property: property._id, guest: req.user._id, host: property.host, checkIn: start, checkOut: end, guests: count, totalPrice: nights * property.price });
    res.status(201).json({ booking: await booking.populate([{ path: "property" }, { path: "guest", select: "name email" }, { path: "host", select: "name email" }]) });
}));
router.get("/api/bookings/mine", auth, asyncRoute(async (req, res) => {
    const bookings = await Booking.find({ guest: req.user._id }).populate("property").populate("host", "name email").sort({ checkIn: -1 });
    res.json({ bookings });
}));
router.get("/api/bookings/host", auth, asyncRoute(async (req, res) => {
    if (req.user.role !== "host") return res.status(403).json({ message: "Switch to a host profile to view listing bookings" });
    const bookings = await Booking.find({ host: req.user._id }).populate("property").populate("guest", "name email phone").sort({ checkIn: 1 });
    res.json({ bookings });
}));
router.patch("/api/bookings/:id/cancel", auth, asyncRoute(async (req, res) => {
    const booking = await Booking.findOne({ _id: req.params.id, guest: req.user._id, status: "confirmed" });
    if (!booking) return res.status(404).json({ message: "Active booking not found" });
    booking.status = "cancelled";
    await booking.save();
    res.json({ booking });
}));

router.use((error, _req, res, _next) => {
    console.error(error);
    const status = error.status || (error instanceof multer.MulterError ? 400 : error.name === "ValidationError" || error.name === "CastError" ? 400 : 500);
    const message = error.status || error instanceof multer.MulterError || error.name === "ValidationError" ? error.message : "Server error";
    res.status(status).json({ message });
});

module.exports = router;
