const mongoose = require("mongoose");

const matchSchema = new mongoose.Schema({
    matchId: {
        type: String,
        required: true,
        unique: true
    },
    teamA: {
        type: String,
        required: true
    },
    teamB: {
        type: String,
        required: true
    },
    battingTeam: {
        type: String,
        required: true
    },
    bowlingTeam: {
        type: String,
        required: true
    },
    innings: {
        type: Number,
        default: 1
    },
    runs: {
        type: Number,
        default: 0
    },
    wickets: {
        type: Number,
        default: 0
    },
    legalBalls: {
        type: Number,
        default: 0
    },
    totalOvers: {
        type: Number,
        default: 20
    },
    lastSeq: {
        type: Number,
        default: 0
    },
    cycle: {
        type: Number,
        default: 1
    },
    target: {
        type: Number,
        default: null
    },
    status: {
        type: String,
        enum: ["upcoming", "live", "completed"],
        default: "upcoming"
    },



    firstInningsRuns: {
        type: Number,
        default: null
    },
    result: {
        type: String,
        default: null
    },
    predictionVersion: {
        type: Number,
        default: 0
    }

    
}, {
    timestamps: true
});

module.exports = mongoose.model("Match", matchSchema);