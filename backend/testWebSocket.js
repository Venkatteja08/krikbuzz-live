const WebSocket = require("ws");

const CLIENT_COUNT = 50;
const clients = [];
const received = new Map();

let connected = 0;
let testedSeq = null;

for (let i = 0; i < CLIENT_COUNT; i++) {

    const socket = new WebSocket(
        "ws://localhost:5000/ws?matchId=demo&since=228"
    );

    clients.push(socket);

    socket.on("open", () => {
        connected++;

        console.log(`Connected: ${connected}/${CLIENT_COUNT}`);
    });

    socket.on("message", (message) => {

        const data = JSON.parse(message);

        if (data.type !== "ball") {
            return;
        }

        if (connected !== CLIENT_COUNT) {
            return;
        }

        if (!received.has(data.seq)) {
            received.set(data.seq, new Map());
        }

        const deliveries = received.get(data.seq);

        deliveries.set(i, Date.now());

        if (
            deliveries.size === CLIENT_COUNT &&
            testedSeq === null
        ) {
            testedSeq = data.seq;

            const times = [...deliveries.values()];

            const duration =
                Math.max(...times) - Math.min(...times);

            console.log("\n--- Test Result ---");
            console.log("Sequence:", data.seq);
            console.log("Clients received:", deliveries.size);
            console.log("Delivery spread:", duration, "ms");

            console.log(
                duration <= 1000 ? "PASS" : "FAIL"
            );

            clearTimeout(timeout);

            clients.forEach(client => client.close());
        }
    });

    socket.on("error", (error) => {
        console.error(`Client ${i}:`, error.message);
    });
}

const timeout = setTimeout(() => {
    console.log("Test timed out");
    clients.forEach(client => client.terminate());
}, 30000);