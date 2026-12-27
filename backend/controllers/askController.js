const {
    askMatchQuestion
} = require("../services/askService");

const askQuestion = async (req, res) => {

    try {

        const { id } = req.params;
        const { question } = req.body;

        if (
            typeof question !== "string" ||
            !question.trim() ||
            question.trim().length > 500
        ) {
            return res.status(400).json({
                message: "Invalid question"
            });
        }

        const answer = await askMatchQuestion(
            id,
            question.trim()
        );

        if (answer === null) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        return res.status(200).json({
            answer
        });

    } catch (error) {

        console.error("Ask AI error:", error.message);

        return res.status(503).json({
            message: "Unable to answer the question at this time"
        });
    }
};

module.exports = {
    askQuestion
};