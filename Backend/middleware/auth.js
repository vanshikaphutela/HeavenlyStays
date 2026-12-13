const jwt = require("jsonwebtoken");
const User = require("../models/User");

module.exports = async (req, res, next) => {
    try {
        const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
        if (!token) return res.status(401).json({ message: "Authentication required" });
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(payload.sub);
        if (!user) return res.status(401).json({ message: "Account no longer exists" });
        req.user = user;
        next();
    } catch (error) {
        return res.status(401).json({ message: "Invalid or expired session" });
    }
};
