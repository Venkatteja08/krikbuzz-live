const mongoose = require("mongoose");

const ballSchema = new mongoose.Schema({
    matchId: {
        type: String,
        required: true
    },
    seq: {
        type: Number,
        required: true
    },
    cycle: {
        type: Number,
        required: true
    },
    innings: {
        type: Number,
        required: true
    },
    over: {
        type: Number,
        required: true
    },
    ball: {
        type: Number,
        required: true
    },
    battingTeam: {
        type: String,
        required: true
    },
    runs: {
        type: Number,
        default: 0
    },
    extraType: {
        type: String,
        enum: ["none", "wide", "no-ball"],
        default: "none"
    },
    extraRuns: {
        type: Number,
        default: 0
    },
    isWicket: {
        type: Boolean,
        default: false
    },
    isLegal: {
        type: Boolean,
        default: true
    },
    totalRuns: {
        type: Number,
        required: true
    },
    totalWickets: {
        type: Number,
        required: true
    },
    legalBalls: {
        type: Number,
        required: true
    },
    commentary: {
        type: String,
        default: ""
    },

    target: {
    type: Number,
    default: null
    },

    firstInningsRuns: {
        type: Number,
        default: null
    },

    status: {
        type: String,
        enum: ["upcoming", "live", "completed"],
        default: "live"
    },

    result: {
        type: String,
        default: null
    }

    
}, {
    timestamps: true
});

ballSchema.index(
    { matchId: 1, seq: 1 },
    { unique: true }
);

module.exports = mongoose.model("Ball", ballSchema);