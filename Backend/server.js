const express = require("express");
const dotenv = require("dotenv");
const path = require("node:path");
const cors = require("cors");
const connectDB = require("./config/db");
const routes = require("./routes");

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((origin) => origin.trim());
app.use(cors({ origin: allowedOrigins, credentials: true }));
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
