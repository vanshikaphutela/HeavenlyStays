const express = require("express");

const router = express.Router();

router.get("/", (req, res) => {
    res.send("Welcome to Heavenly Stays Backend 🚀");
});

module.exports = router;