const Match = require("../models/Match");

//2
const mongoose = require("mongoose");
const Ball = require("../models/Ball");
const { generateBall } = require("../simulator/ballGenerator");


const {
    settlePredictions,
    cancelUnplayedPredictions
} = require("./predictionService");


const initalizeDemoMatch = async () => {

    const match = await Match.findOneAndUpdate(
        { matchId : "demo" },
        {
            $setOnInsert : { // values are assigned only when new document is created
                matchId: "demo",
                teamA: "India",
                teamB: "Australia",
                battingTeam: "India",
                bowlingTeam: "Australia",
                innings: 1,
                runs: 0,
                wickets: 0,
                legalBalls: 0,
                totalOvers: 1,
                lastSeq: 0,
                cycle: 1,
                target: null,
                status: "live",
                firstInningsRuns: null,
                result: null
            }
        },
         {
            upsert: true,
            new: true
        }

    );

    console.log("Demo match initialized");

    return match;
}


















const isInningsEnded = (match) => {
    return (
        match.wicketes >= 10 ||
        match.legalBalls >= match.totalOvers * 6 ||
        (
            match.innings === 2 &&
            match.target !== null &&
            match.runs > match.target
        )
    );
};



const startSecondInnings = (match) => {
    match.firstInningsRuns = match.runs;
    match.target = match.runs + 1;

    match.innings = 2;

    const prevBattingTeam = match.battingTeam;

    match.battingTeam = match.bowlingTeam;
    match.bowlingTeam = prevBattingTeam;

    match.wickets = 0;
    match.runs = 0;
    match.legalBalls = 0;



}


const completeMatch = (match) => {
    match.status = "completed";

    if(match.runs >= match.target) {

        const wicketsRemaining = 10 - match.wicketes;

        match.result = `${match.battingTeam} won by ${wicketsRemaining} wickets`;

    } else if(match.runs === match.firstInningsRuns) {
        
        match.result = "match tied";
    } else {

        const winningMargin = match.firstInningsRuns - match.runs;

        match.result = `${match.bowlingTeam} won by ${winningMargin} runs`
    }
}





const restartDemoMatch = (match) => {

    match.cycle += 1;

    match.innings = 1;

    match.battingTeam = match.teamA;
    match.bowlingTeam = match.teamB;

    match.runs = 0;
    match.wicketes = 0;
    match.legalBalls = 0;

    match.target = null;
    match.firstInningsRuns = null;
    match.result = null;

    match.status = "live";
}










const processBall = async (matchId) => {
    const session = await mongoose.startSession();

    try {
        let savedBall;
        let leaderboardUpdated = false;

        await session.withTransaction(async () => {

            leaderboardUpdated = false;

            const match = await Match.findOne({
                matchId
            }).session(session);

            if (!match) {
                throw new Error("Match not found");
            }

            if (match.matchId === "demo" && match.status === "completed") {
                
                restartDemoMatch(match);
            }

            if (match.status !== "live") {
                
                throw new Error("Match is not live");
            }

            if(isInningsEnded(match)) {
                if(match.innings === 1) {
                    startSecondInnings(match);
                }else {
                    throw new Error("Innings has ended");
                }
            }

            const outcome = generateBall();

            const over = Math.floor(match.legalBalls / 6);
            const ball = (match.legalBalls % 6) + 1;

            match.runs += outcome.runs + outcome.extraRuns;

            if (outcome.isWicket) {
                match.wickets += 1;
            }

            if (outcome.isLegal) {
                match.legalBalls += 1;
            }

            match.lastSeq += 1;

           // Check match completion BEFORE creating the ball snapshot

            if (match.innings === 2 && isInningsEnded(match)) {
                completeMatch(match);
            }

            const delivery = new Ball({

                matchId: match.matchId,
                seq: match.lastSeq,
                cycle: match.cycle,
                innings: match.innings,
                over,
                ball,
                battingTeam: match.battingTeam,

                ...outcome,

                totalRuns: match.runs,
                totalWickets: match.wickets,
                legalBalls: match.legalBalls,

                // NEW: Match state snapshot
                target: match.target,
                firstInningsRuns: match.firstInningsRuns,
                status: match.status,
                result: match.result

            });

            await match.save({ session });

            savedBall = await delivery.save({ session });




            const isOverCompleted =
                outcome.isLegal && match.legalBalls % 6 === 0;

            const inningsEnded = isInningsEnded(match);

            // Settle the played over

            if (isOverCompleted || inningsEnded) {

                await settlePredictions(
                    match.matchId,
                    match.cycle,
                    match.innings,
                    over,
                    session
                );

                leaderboardUpdated = true;
            }

            // NEW: Cancel predictions for unplayed overs

            if (inningsEnded) {

                const cancelledCount =
                    await cancelUnplayedPredictions(
                        match.matchId,
                        match.cycle,
                        match.innings,
                        over,
                        session
                    );

                if (cancelledCount > 0) {

                    console.log(
                        `${cancelledCount} unplayed over predictions cancelled`
                    );
                }
            }

            




        });

        return {
            ball: savedBall,
            leaderboardUpdated
        };

    } finally {
        await session.endSession();
    }
};






module.exports = { initalizeDemoMatch, processBall}