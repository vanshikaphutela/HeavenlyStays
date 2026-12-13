const mongoose = require("mongoose");

const rewardTransactionSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, unique: true },
    paidAmount: { type: Number, required: true, min: 0 },
    points: { type: Number, required: true, min: 0 },
    reversed: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model("RewardTransaction", rewardTransactionSchema);
