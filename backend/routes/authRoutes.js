const express = require("express");

const {
    signup,
    login
} = require("../controllers/authController");

const {
    protect
} = require("../middleware/authMiddleware");

// NEW
const {
    loginLimiter,
    signupLimiter
} = require("../middleware/authRateLimiter");

const router = express.Router();

// UPDATED
router.post("/signup", signupLimiter, signup);

router.post("/login", loginLimiter, login);

router.get("/me", protect, (req, res) => {

    return res.json({
        user: req.user
    });

});

module.exports = router;