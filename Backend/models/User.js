const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    name: { type: String, trim: true, default: "" },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, select: false },
    role: { type: String, enum: ["guest", "host"], default: "guest" },
    phone: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    avatar: { url: String, publicId: String },
    emailVerified: { type: Boolean, default: false },
    rewardPoints: { type: Number, default: 0, min: 0 },
    otpHash: { type: String, select: false },
    otpExpiresAt: { type: Date, select: false },
    lastLoginAt: Date
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
