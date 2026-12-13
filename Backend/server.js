const express = require("express");
const dotenv = require("dotenv");
const path = require("node:path");
const cors = require("cors");
const connectDB = require("./config/db");
const routes = require("./routes");

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();

const normalizeOrigin = (origin) => {
    try { return new URL(origin).origin; } catch (_error) { return ""; }
};
const allowedOrigins = new Set([
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://heavenly-stays.vercel.app",
    ...(process.env.CLIENT_URL || "").split(",").map((origin) => origin.trim()).filter(Boolean)
].map(normalizeOrigin).filter(Boolean));
app.use(cors({
    origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        callback(null, allowedOrigins.has(normalizeOrigin(origin)));
    },
    credentials: true
}));
app.use(express.json({ limit: "1mb" }));

app.use("/", routes);

const PORT = process.env.PORT || 5001;

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`🚀 Server is running on port ${PORT}`);
    });
};

startServer().catch((error) => {
    console.error("❌ Server startup failed");
    console.error(error.message);
    process.exitCode = 1;
});
