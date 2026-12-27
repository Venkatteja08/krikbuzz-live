const { rateLimit } = require("express-rate-limit");

const chatRateLimiter = rateLimit({

    windowMs: 10 * 1000,

    limit: 5,

    keyGenerator: (req) => {
        return req.user._id.toString();
    },

    message: {
        message: "Too many messages. Please try again later."
    },

    standardHeaders: true,

    legacyHeaders: false

});

module.exports = chatRateLimiter;