const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({
    property: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true, index: true },
    guest: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    host: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    checkIn: { type: Date, required: true },
    checkOut: { type: Date, required: true },
    guests: { type: Number, required: true, min: 1 },
    adults: { type: Number, default: 1, min: 1 },
    children: { type: Number, default: 0, min: 0 },
    infants: { type: Number, default: 0, min: 0 },
    pricing: {
        nights: { type: Number, default: 0 },
        nightlyRate: { type: Number, default: 0 },
        subtotal: { type: Number, default: 0 },
        cleaningFee: { type: Number, default: 0 },
        addOnsTotal: { type: Number, default: 0 },
        discount: { type: Number, default: 0 },
        total: { type: Number, default: 0 },
        currency: { type: String, default: "INR" }
    },
    selectedAddOns: [{ name: String, description: String, billingUnit: String, quantity: Number, unitPrice: Number, total: Number }],
    coupon: { code: String, discountType: String, discountValue: Number },
    requestExpiresAt: Date,
    totalPrice: { type: Number, required: true, min: 0 },
    paymentStatus: { type: String, enum: ["unpaid", "paid", "refunded"], default: "unpaid" },
    paidAt: Date,
    rewardPointsAwarded: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ["requested", "confirmed", "declined", "cancelled", "expired", "completed"], default: "confirmed" },
    guestMessage: { type: String, trim: true, maxlength: 1000, default: "" },
    hostRespondedAt: Date
}, { timestamps: true });

bookingSchema.index({ property: 1, checkIn: 1, checkOut: 1, status: 1 });
module.exports = mongoose.model("Booking", bookingSchema);
