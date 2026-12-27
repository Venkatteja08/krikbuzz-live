const { rateLimit } = require("express-rate-limit");

const askRateLimiter = rateLimit({

    windowMs: 60 * 1000,

    limit: 3,

    keyGenerator: (req) => {
        return req.user._id.toString();
    },

    standardHeaders: true,

    legacyHeaders: false,

    message: {
        message: "You can ask only 3 questions per minute. Please try again later."
    }

});

module.exports = askRateLimiter;