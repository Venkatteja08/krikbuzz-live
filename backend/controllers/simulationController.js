const Match = require("../models/Match");

const {
    simulateDelivery
} = require("../simulator/matchSimulator");

const simulate = async (req, res) => {

    try {

        const { id } = req.params;

        const match = await Match.exists({
            matchId: id
        });

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        const wss = req.app.get("wss");

        const ball = await simulateDelivery(wss, id);

        if (!ball) {
            return res.status(409).json({
                message: "Delivery already being processed"
            });
        }

        return res.status(200).json({
            message: "Delivery simulated successfully",
            ball
        });

    } catch (error) {

        console.error(
            "Simulation error:",
            error.message
        );

        return res.status(500).json({
            message: "Unable to simulate delivery"
        });
    }
};

module.exports = {
    simulate
};