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
    capacity: { type: Number, required: true, min: 1 },
    amenities: [{ type: String, trim: true }],
    images: [{ url: String, publicId: String }],
    active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model("Property", propertySchema);
