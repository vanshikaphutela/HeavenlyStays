const mongoose = require("mongoose");

const connectDB = async () => {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri) {
        throw new Error("MONGO_URI is not set. Add it to Backend/.env before starting the server.");
    }

    try {
        await mongoose.connect(mongoUri);

        console.log("✅ MongoDB Connected Successfully");
    } catch (error) {
        throw new Error(`Database connection failed: ${error.message}`, { cause: error });
    }
};

module.exports = connectDB;