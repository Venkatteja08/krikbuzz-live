const Ball = require("../models/Ball");

const { WebSocket } = require("ws"); // NEW

const { generateAIResponse } = require("./aiService");

const { broadcastToMatch } = require("../websocket/socketServer");

const BATCH_SIZE = 6;

// CHANGED: Maximum one AI request every 20 minutes
const MIN_REQUEST_INTERVAL = 20 * 60 * 1000;

// NEW
const RATE_LIMIT_COOLDOWN = 60 * 60 * 1000;
const MAX_PENDING_BALLS = 24;

let pendingBalls = [];
let processing = false;
let lastRequestTime = 0;

// NEW
let cooldownUntil = 0;

// NEW: Check whether viewers are connected
const hasActiveViewers = (wss, matchId) => {

    return Array.from(wss.clients).some(client =>

        client.readyState === WebSocket.OPEN &&
        client.matchId === matchId &&
        !client.isReplaying

    );
};

const generateFallback = (ball) => {

    if (ball.isWicket) {
        return `WICKET! ${ball.battingTeam} are now ${ball.totalRuns}/${ball.totalWickets}.`;
    }

    if (ball.extraType === "wide") {
        return `Wide ball. ${ball.extraRuns} extra run(s) added.`;
    }

    if (ball.extraType === "no-ball") {
        return `No-ball. ${ball.runs + ball.extraRuns} run(s) added.`;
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

// NEW: Common function to save and broadcast commentary
const saveCommentary = async (
    wss,
    ball,
    commentary,
    source
) => {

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
};

// NEW: Check whether AI generation is allowed
const canUseAI = () => {

    const now = Date.now();

    return (
        now >= cooldownUntil &&
        now - lastRequestTime >= MIN_REQUEST_INTERVAL
    );
};

const processCommentaryBatch = async () => {

    if (processing || pendingBalls.length < BATCH_SIZE) {
        return;
    }

    processing = true;

    const batch = pendingBalls.splice(0, BATCH_SIZE);

    try {

        // NEW: Check viewers again before calling AI
        const viewersConnected = batch.some(({ wss, ball }) =>
            hasActiveViewers(wss, ball.matchId)
        );

        if (!viewersConnected || !canUseAI()) {

            for (const { wss, ball } of batch) {

                await saveCommentary(
                    wss,
                    ball,
                    generateFallback(ball),
                    "fallback"
                );
            }

            return;
        }

        lastRequestTime = Date.now();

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
                JSON.stringify(ballData),
                process.env.GROQ_MODEL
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

            // NEW: Stop AI requests temporarily after 429
            if (error.status === 429) {

                cooldownUntil =
                    Date.now() + RATE_LIMIT_COOLDOWN;

                console.log(
                    "AI commentary cooldown until:",
                    new Date(cooldownUntil).toISOString()
                );
            }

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

            await saveCommentary(
                wss,
                ball,
                commentary,
                source
            );
        }

        console.log(
            `Commentary batch processed: ${batch.length} balls`
        );

    } finally {

        processing = false;
    }
};

const queueCommentary = (wss, ball) => {

    // NEW: Use fallback immediately when AI is unavailable
    if (
        !hasActiveViewers(wss, ball.matchId) ||
        !canUseAI() ||
        pendingBalls.length >= MAX_PENDING_BALLS
    ) {

        saveCommentary(
            wss,
            ball,
            generateFallback(ball),
            "fallback"
        );

        return;
    }

    pendingBalls.push({ wss, ball });

    processCommentaryBatch().catch(error => {

        console.error(
            "Commentary processing error:",
            error.message
        );
    });
};

module.exports = { queueCommentary };