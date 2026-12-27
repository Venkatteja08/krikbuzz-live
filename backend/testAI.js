require("dotenv").config();

const {
    generateAIResponse
} = require("./services/aiService");

const testAI = async () => {

    try {

        const response = await generateAIResponse(

            "You are a cricket commentator. " +
            "Use only the provided facts. " +
            "Respond in one sentence.",

            "India scored 6 runs. " +
            "The current score is 48/1."

        );

        console.log("AI Response:", response);

    } catch (error) {

        console.error("AI Error:", error.message);
    }
};

testAI();