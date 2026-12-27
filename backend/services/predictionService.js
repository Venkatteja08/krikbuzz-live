const Ball = require("../models/Ball");
const Prediction = require("../models/Prediction");

const getBucket = (runs) => {

    if (runs <= 5) {
        return "0-5";
    }

    if (runs <= 10) {
        return "6-10";
    }

    return "11+";
};

const calculatePoints = (predictedBucket, actualBucket) => {

    const buckets = ["0-5", "6-10", "11+"];

    const predictedIndex = buckets.indexOf(predictedBucket);
    const actualIndex = buckets.indexOf(actualBucket);

    const difference = Math.abs(
        predictedIndex - actualIndex
    );

    if (difference === 0) {
        return 10;
    }

    if (difference === 1) {
        return 3;
    }

    return 0;
};

const settlePredictions = async (
    matchId,
    cycle,
    innings,
    over,
    session
) => {

    const balls = await Ball.find({
        matchId,
        cycle,
        innings,
        over
    }).session(session);

    const actualRuns = balls.reduce((total, ball) => {
        return total + ball.runs + ball.extraRuns;
    }, 0);

    const actualBucket = getBucket(actualRuns);

    const predictions = await Prediction.find({
        matchId,
        cycle,
        innings,
        over,
        status: "pending"
    }).session(session);

    for (const prediction of predictions) {

        prediction.actualRuns = actualRuns;

        prediction.points = calculatePoints(
            prediction.bucket,
            actualBucket
        );

        prediction.status = "settled";

        await prediction.save({ session });
    }
};







const getLeaderboard = async (matchId) => {

    const leaderboard = await Prediction.aggregate([

        {
            $match: {
                matchId,
                status: "settled"
            }
        },

        {
            $group: {
                _id: "$userId",
                totalPoints: { $sum: "$points" },
                totalPredictions: { $sum: 1 }
            }
        },

        {
            $lookup: {
                from: "users",
                localField: "_id",
                foreignField: "_id",
                as: "user"
            }
        },

        {
            $unwind: "$user"
        },

        {
            $project: {
                _id: 0,
                userId: "$_id",
                name: "$user.name",
                totalPoints: 1,
                totalPredictions: 1
            }
        },

        {
            $sort: {
                totalPoints: -1,
                userId: 1
            }
        }

    ]);

    return leaderboard.map((user, index) => ({
        ...user,
        rank: index + 1
    }));
};







const cancelUnplayedPredictions = async (
    matchId,
    cycle,
    innings,
    completedOver,
    session
) => {

    const result = await Prediction.updateMany(

        {
            matchId,
            cycle,
            innings,

            over: {
                $gt: completedOver
            },

            status: "pending"
        },

        {
            $set: {
                status: "cancelled",
                points: 0,
                actualRuns: null
            }
        },

        {
            session
        }
    );

    return result.modifiedCount;
};




module.exports = {
    settlePredictions,
    getLeaderboard,

    // NEW
    cancelUnplayedPredictions
};