const { processBall } = require("../services/matchService");

const {
    broadcastBall,
    broadcastToMatch
} = require("../websocket/socketServer");

const {
    getLeaderboard
} = require("../services/predictionService");

// NEW
const {
    queueCommentary
} = require("../services/commentaryService");

const processingMatches = new Set();

let intervalId = null;

const simulateDelivery = async (wss, matchId) => {

    if (processingMatches.has(matchId)) {
        return null;
    }

    processingMatches.add(matchId);

    try {

        const {
            ball,
            leaderboardUpdated
        } = await processBall(matchId);

        broadcastBall(wss, ball);

        // NEW: Queue delivery for AI commentary
        queueCommentary(wss, ball);

        console.log(
            `Seq: ${ball.seq} | ` +
            `Cycle: ${ball.cycle} | ` +
            `Innings: ${ball.innings} | ` +
            `Score: ${ball.totalRuns}/${ball.totalWickets}`
        );

        if (leaderboardUpdated) {

            const leaderboard = await getLeaderboard(matchId);

            broadcastToMatch(wss, matchId, {

                type: "leaderboard",
                matchId,
                leaderboard

            });
        }

        return ball;

    } finally {

        processingMatches.delete(matchId);
    }
};

const startMatchSimulator = (wss) => {

    if (intervalId !== null) {
        return;
    }

    intervalId = setInterval(async () => {

        try {

            await simulateDelivery(wss, "demo");

        } catch (error) {

            console.error(
                "Simulator error:",
                error.message
            );
        }

    }, 2500);

    console.log("Match simulator started");
};

module.exports = {
    startMatchSimulator,
    simulateDelivery
};