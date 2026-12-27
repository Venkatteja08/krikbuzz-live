const mongoose = require("mongoose");
const Match = require("../models/Match");
const Ball = require("../models/Ball");
const Prediction = require("../models/Prediction");


const {
    getLeaderboard
} = require("../services/predictionService");




const submitPrediction = async (req, res) => {

    const { id } = req.params;
    const { innings, over, bucket } = req.body;

    if (req.user.role !== "fan") {
        return res.status(403).json({
            message: "Only fans can submit predictions"
        });
    }

    if (
        ![1, 2].includes(innings) ||
        !Number.isInteger(over) ||
        over < 0 ||
        !["0-5", "6-10", "11+"].includes(bucket)
    ) {
        return res.status(400).json({
            message: "Invalid prediction data"
        });
    }

    const session = await mongoose.startSession();

    try {

        let prediction;

        await session.withTransaction(async () => {

            const match = await Match.findOne({
                matchId: id
            }).session(session);

            if (!match) {
                throw new Error("Match not found");
            }

            if (match.status !== "live") {
                throw new Error("Match is not live");
            }

            if (innings !== match.innings) {
                throw new Error("Invalid innings");
            }

            if (over >= match.totalOvers) {
                throw new Error("Invalid over");
            }

            if (
                match.wickets >= 10 ||
                match.legalBalls >= match.totalOvers * 6
            ) {
                throw new Error("Innings has ended");
            }

            const currentOver = Math.floor(
                match.legalBalls / 6
            );

            if (over < currentOver) {
                throw new Error("Over already completed");
            }

            const existingBall = await Ball.exists({
                matchId: id,
                cycle: match.cycle,
                innings,
                over
            }).session(session);

            if (existingBall) {
                throw new Error("Over already started");
            }

            match.predictionVersion += 1;

            await match.save({ session });

            const predictions = await Prediction.create(
                [{
                    userId: req.user._id,
                    matchId: id,
                    cycle: match.cycle,
                    innings,
                    over,
                    bucket
                }],
                { session }
            );

            prediction = predictions[0];
        });

        return res.status(201).json({
            message: "Prediction submitted successfully",
            prediction
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Prediction already submitted"
            });
        }

        const statusCodes = {
            "Match not found": 404,
            "Match is not live": 400,
            "Invalid innings": 400,
            "Invalid over": 400,
            "Innings has ended": 400,
            "Over already completed": 409,
            "Over already started": 409
        };

        return res.status(
            statusCodes[error.message] || 500
        ).json({
            message: statusCodes[error.message]
                ? error.message
                : "Internal server error"
        });

    } finally {
        await session.endSession();
    }
};





const fetchLeaderboard = async (req, res) => {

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

        const leaderboard = await getLeaderboard(id);

        return res.status(200).json({
            leaderboard
        });

    } catch (error) {

        console.error(error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};





module.exports = {
    submitPrediction,
    fetchLeaderboard
};