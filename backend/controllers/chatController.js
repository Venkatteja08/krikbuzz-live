const Chat = require("../models/Chat");
const Match = require("../models/Match");

const {
    broadcastToMatch
} = require("../websocket/socketServer");

const {
    moderateMessage
} = require("../services/moderationService");



const sendMessage = async (req, res) => {

    try {

        const { id } = req.params;
        const { text } = req.body;

        if (
            typeof text !== "string" ||
            !text.trim() ||
            text.trim().length > 500
        ) {
            return res.status(400).json({
                message: "Invalid chat message"
            });
        }

        const match = await Match.exists({
            matchId: id
        });

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        // AI moderation will be added here.
        let isSafe;

        try {

            isSafe = await moderateMessage(text.trim());

        } catch (error) {

            console.error("Moderation error:", error.message);

            return res.status(503).json({
                message: "Chat moderation temporarily unavailable"
            });
        }

        if (!isSafe) {

            return res.status(422).json({
                message: "Message rejected due to inappropriate content"
            });
        }
        


        const chat = await Chat.create({
            matchId: id,
            userId: req.user._id,
            text: text.trim()
        });

        const message = {
            id: chat._id,
            matchId: chat.matchId,
            userId: req.user._id,
            name: req.user.name,
            text: chat.text,
            createdAt: chat.createdAt
        };

        const wss = req.app.get("wss");

        broadcastToMatch(wss, id, {
            type: "chat",
            message
        });

        return res.status(201).json({
            message
        });

    } catch (error) {

        console.error("Chat error:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};











const getMessages = async (req, res) => {

    try {

        const { id } = req.params;

        const match = await Match.exists({
            matchId: id
        });

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        const chats = await Chat.find({
            matchId: id
        })
        .sort({ createdAt: -1, _id: -1 })
        .limit(50)
        .populate("userId", "name")
        .lean();

        const messages = chats.reverse().map(chat => ({
            id: chat._id,
            matchId: chat.matchId,
            userId: chat.userId?._id,
            name: chat.userId?.name || "Unknown user",
            text: chat.text,
            createdAt: chat.createdAt
        }));

        return res.status(200).json({
            messages
        });

    } catch (error) {

        console.error(error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};







module.exports = {
    sendMessage,
    getMessages
};