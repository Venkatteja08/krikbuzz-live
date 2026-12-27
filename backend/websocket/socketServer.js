const {
    WebSocketServer,
    WebSocket
} = require("ws");

const Match = require("../models/Match");
const Ball = require("../models/Ball");

const sendBall = (client, ball) => {

    if (
        client.readyState !== WebSocket.OPEN ||
        ball.seq <= client.lastSeq
    ) {
        return;
    }

    client.send(JSON.stringify({
        ...ball,
        type: "ball"
    }));

    client.lastSeq = ball.seq;
};

const initializeWebSocket = (server) => {

    const wss = new WebSocketServer({
        server,
        path: "/ws"
    });

    wss.on("connection", async (ws, req) => {

        // NEW: Mark connection as alive
        ws.isAlive = true;

        // NEW: Listen for pong frames
        ws.on("pong", () => {
            ws.isAlive = true;
        });

        ws.on("error", error => {
            console.error(
                "WebSocket error:",
                error.message
            );
        });

        ws.on("close", () => {
            console.log("WebSocket client disconnected");
        });

        try {

            const url = new URL(
                req.url,
                "http://localhost"
            );

            const matchId = url.searchParams.get("matchId");

            const since = Number(
                url.searchParams.get("since") ?? 0
            );

            if (!matchId) {
                ws.close(1008, "Match ID is required");
                return;
            }

            if (
                !Number.isSafeInteger(since) ||
                since < 0
            ) {
                ws.close(1008, "Invalid sequence number");
                return;
            }

            ws.matchId = matchId;
            ws.lastSeq = since;
            ws.isReplaying = true;
            ws.pendingBalls = [];

            const match = await Match.findOne({
                matchId
            });

            if (!match) {
                ws.close(1008, "Match not found");
                return;
            }

            if (since > match.lastSeq) {
                ws.close(
                    1008,
                    "Sequence exceeds match history"
                );
                return;
            }

            if (ws.readyState !== WebSocket.OPEN) {
                return;
            }

            ws.send(JSON.stringify({
                type: "connected",
                matchId,
                since
            }));

            const missedBalls = await Ball.find({

                matchId,

                seq: {
                    $gt: since
                }

            })
                .sort({ seq: 1 })
                .lean();

            for (const ball of missedBalls) {
                sendBall(ws, ball);
            }

            ws.pendingBalls.sort(
                (a, b) => a.seq - b.seq
            );

            for (const ball of ws.pendingBalls) {
                sendBall(ws, ball);
            }

            ws.pendingBalls = [];
            ws.isReplaying = false;

            console.log(
                `Client connected to ${matchId}, replay completed`
            );

        } catch (error) {

            console.error(error.message);

            ws.close(1011, "Internal server error");
        }
    });

    // NEW: Heartbeat mechanism

    const heartbeatInterval = setInterval(() => {

        wss.clients.forEach(client => {

            if (client.readyState !== WebSocket.OPEN) {
                return;
            }

            if (client.isAlive === false) {

                console.log(
                    "Terminating unresponsive WebSocket client"
                );

                client.terminate();

                return;
            }

            client.isAlive = false;

            client.ping();

        });

    }, 30000);

    // NEW: Clean up timer when WebSocket server closes

    wss.on("close", () => {

        clearInterval(heartbeatInterval);

    });

    return wss;
};

const broadcastBall = (wss, ball) => {

    const ballData = ball.toObject();

    wss.clients.forEach(client => {

        if (
            client.readyState !== WebSocket.OPEN ||
            client.matchId !== ball.matchId
        ) {
            return;
        }

        if (client.isReplaying) {

            client.pendingBalls.push(ballData);

        } else {

            sendBall(client, ballData);
        }
    });
};

const broadcastToMatch = (wss, matchId, data) => {

    const message = JSON.stringify(data);

    wss.clients.forEach(client => {

        if (
            client.readyState === WebSocket.OPEN &&
            client.matchId === matchId
        ) {

            client.send(message);
        }
    });
};

module.exports = {
    initializeWebSocket,
    broadcastBall,
    broadcastToMatch
};