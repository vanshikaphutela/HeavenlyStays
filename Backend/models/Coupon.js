const mongoose = require("mongoose");

const couponSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    campaign: { type: String, required: true },
    discountType: { type: String, enum: ["percent", "fixed"], required: true },
    discountValue: { type: Number, required: true, min: 1 },
    minimumSpend: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, required: true },
    reservedBooking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", default: null },
    usedBooking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", default: null },
    usedAt: Date
}, { timestamps: true });

couponSchema.index({ user: 1, campaign: 1 }, { unique: true });
module.exports = mongoose.model("Coupon", couponSchema);
