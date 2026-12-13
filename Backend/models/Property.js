const mongoose = require("mongoose");

const propertySchema = new mongoose.Schema({
    host: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    state: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    type: { type: String, default: "Stay", trim: true },
    price: { type: Number, required: true, min: 0 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewCount: { type: Number, min: 0, default: 0 },
    cleaningFee: { type: Number, default: 0, min: 0 },
    capacity: { type: Number, required: true, min: 1 },
    amenities: [{ type: String, trim: true }],
    addOns: [{
        name: { type: String, required: true, trim: true },
        description: { type: String, trim: true, default: "" },
        price: { type: Number, required: true, min: 0 },
        billingUnit: { type: String, enum: ["per_stay", "per_night", "per_guest_per_night"], default: "per_stay" }
    }],
    images: [{ url: String, publicId: String }],
    reservations: [{
        bookingId: { type: mongoose.Schema.Types.ObjectId, required: true },
        checkIn: { type: Date, required: true },
        checkOut: { type: Date, required: true }
    }],
    active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model("Property", propertySchema);
