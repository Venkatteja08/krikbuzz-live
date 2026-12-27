const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const helmet = require("helmet");

const http = require("http");

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");

const { initalizeDemoMatch } = require("./services/matchService");

const matchRoutes = require("./routes/matchRoutes");

const { startMatchSimulator } = require("./simulator/matchSimulator");

const { initializeWebSocket } = require("./websocket/socketServer");

dotenv.config();

const app = express();

// NEW: Trust one proxy hop in production
if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

const server = http.createServer(app);

const wss = initializeWebSocket(server);

app.set("wss", wss);

app.use(helmet());

app.use(cors({
    origin: process.env.FRONTEND_URL,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

app.get("/api/health", async (req, res) => {

    res.status(200).json({
        status: "ok"
    });

});

// NEW: Temporary endpoint for testing proxy configuration
app.get("/api/check-ip", (req, res) => {

    res.json({
        ip: req.ip,
        ips: req.ips,
        forwardedFor: req.headers["x-forwarded-for"],
        remoteAddress: req.socket.remoteAddress
    });

});

app.use("/api/auth", authRoutes);

app.use("/api/matches", matchRoutes);

const PORT = process.env.PORT || 5000;

const startServer = async () => {

    try {

        await connectDB();

        await initalizeDemoMatch();

        server.listen(PORT, () => {

            console.log(`Server running on ${PORT}`);

            startMatchSimulator(wss);

        });

    } catch (err) {

        console.log("Startup failed:", err.message);

        process.exit(1);
    }
};

startServer();