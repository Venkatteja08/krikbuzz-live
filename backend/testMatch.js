require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Match = require("./models/Match");
const { processBall } = require("./services/matchService");

const testMatch = async () => {
    try {
        await connectDB();

        for (let i = 0; i < 30; i++) {

            const ball = await processBall("demo");

            const match = await Match.findOne({
                matchId: "demo"
            });

            console.log({
                seq: ball.seq,
                cycle: ball.cycle,
                innings: ball.innings,
                battingTeam: ball.battingTeam,
                runs: ball.runs,
                extraType: ball.extraType,
                isWicket: ball.isWicket,
                score: `${ball.totalRuns}/${ball.totalWickets}`,
                overs: `${Math.floor(ball.legalBalls / 6)}.${ball.legalBalls % 6}`,
                target: match.target,
                status: match.status,
                result: match.result
            });
        }

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.disconnect();
    }
};

testMatch();