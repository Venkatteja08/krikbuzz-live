const express = require("express");

const askRateLimiter = require("../middleware/askRateLimiter");

const {
    getMatches,
    getBalls
} = require("../controllers/matchController");

const router = express.Router();

router.get("/",getMatches);

router.get("/:id/balls",getBalls);


const {
    submitPrediction
} = require("../controllers/predictionController");

const {
    protect,
    adminOnly
} = require("../middleware/authMiddleware");


router.post(
    "/:id/predictions",
    protect,
    submitPrediction
);

const {
    // submitPrediction,
    fetchLeaderboard
} = require("../controllers/predictionController");



router.get(
    "/:id/leaderboard",
    fetchLeaderboard
);



const {
    sendMessage,
    getMessages
} = require("../controllers/chatController");

const chatRateLimiter = require(
    "../middleware/chatRateLimiter"
);




router.post(
    "/:id/chat",
    protect,
    chatRateLimiter,
    sendMessage
);

router.get(
    "/:id/chat",
    getMessages
);


const {
    askQuestion
} = require("../controllers/askController");




router.post(
    "/:id/ask",
    protect,
    askRateLimiter,
    askQuestion
);


const {
    simulate
} = require("../controllers/simulationController");


router.post(
    "/:id/simulate",
    protect,
    adminOnly,
    simulate
);



module.exports = router;