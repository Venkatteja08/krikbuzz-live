const Ball = require("../models/Ball");

const { generateAIResponse } = require("./aiService");

const { broadcastToMatch } = require("../websocket/socketServer");

const BATCH_SIZE = 6;
const MIN_REQUEST_INTERVAL = 15000;

let pendingBalls = [];
let processing = false;
let lastRequestTime = 0;

const generateFallback = (ball) => {

    if (ball.isWicket) {
        return `WICKET! ${ball.battingTeam} are now ${ball.totalRuns}/${ball.totalWickets}.`;
    }

    if (ball.extraType === "wide") {
        return "Wide ball. Extra run added.";
    }

    if (ball.extraType === "no-ball") {
        return "No-ball. Extra run added.";
    }

    if (ball.runs === 6) {
        return "SIX! Six runs added to the score.";
    }

    if (ball.runs === 4) {
        return "FOUR! Four runs added to the score.";
    }

    if (ball.runs === 0) {
        return "Dot ball. No runs scored.";
    }

    return `${ball.runs} run(s) scored.`;
};

const processCommentaryBatch = async () => {

    if (processing || pendingBalls.length < BATCH_SIZE) {
        return;
    }

    if (Date.now() - lastRequestTime < MIN_REQUEST_INTERVAL) {
        return;
    }

    processing = true;

    const batch = pendingBalls.splice(0, BATCH_SIZE);

    lastRequestTime = Date.now();

    try {

        const ballData = batch.map(({ ball }) => ({

            seq: ball.seq,
            innings: ball.innings,
            battingTeam: ball.battingTeam,
            over: ball.over,
            ball: ball.ball,
            runs: ball.runs,
            extraType: ball.extraType,
            extraRuns: ball.extraRuns,
            isWicket: ball.isWicket,
            totalRuns: ball.totalRuns,
            totalWickets: ball.totalWickets

        }));

        const systemPrompt = `
You are a cricket commentator.

Generate exactly one short commentary sentence
for every supplied delivery.

Use only the provided ball data.

Do not invent player names, shot types,
field positions, weather or crowd reactions.

Return only a valid JSON array in this format:

[
    {
        "seq": 101,
        "commentary": "Four runs added to India's score."
    }
]

Include every supplied sequence number exactly once.
Do not include markdown or additional explanations.
`;

        let results = [];

        try {

            const response = await generateAIResponse(
                systemPrompt,
                JSON.stringify(ballData)
            );

            const cleanedResponse = response
                .replace(/^```(?:json)?\s*/i, "")
                .replace(/\s*```$/, "")
                .trim();

            results = JSON.parse(cleanedResponse);

            if (!Array.isArray(results)) {
                throw new Error("Invalid commentary response");
            }

        } catch (error) {

            console.error(
                "AI commentary batch error:",
                error.message
            );

            results = [];
        }

        const commentaryMap = new Map();

        results.forEach(item => {

            if (
                item &&
                Number.isSafeInteger(item.seq) &&
                typeof item.commentary === "string" &&
                item.commentary.trim()
            ) {

                commentaryMap.set(
                    item.seq,
                    item.commentary.trim()
                );
            }
        });

        for (const { wss, ball } of batch) {

            const aiCommentary = commentaryMap.get(ball.seq);

            const commentary =
                aiCommentary || generateFallback(ball);

            const source = aiCommentary
                ? "ai"
                : "fallback";

            try {

                await Ball.updateOne(
                    {
                        matchId: ball.matchId,
                        seq: ball.seq
                    },
                    {
                        $set: { commentary }
                    }
                );

                broadcastToMatch(wss, ball.matchId, {

                    type: "commentary",
                    matchId: ball.matchId,
                    seq: ball.seq,
                    commentary,
                    source

                });

            } catch (error) {

                console.error(
                    "Commentary save error:",
                    error.message
                );
            }
        }

        console.log(
            `Commentary batch processed: ${batch.length} balls`
        );

    } finally {

        processing = false;
    }
};

const queueCommentary = (wss, ball) => {

    pendingBalls.push({ wss, ball });

    processCommentaryBatch().catch(error => {

        console.error(
            "Commentary processing error:",
            error.message
        );
    });
};

module.exports = { queueCommentary };