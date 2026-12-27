const Groq = require("groq-sdk");

let groq;

const generateAIResponse = async (
    systemPrompt,
    userPrompt,
    model = process.env.GROQ_MODEL // NEW
) => {

    if (!groq) {

        groq = new Groq({
            apiKey: process.env.GROQ_API_KEY,
            timeout: 5000,
            maxRetries: 0
        });
    }

    const completion = await groq.chat.completions.create({

        model: model, // CHANGED

        messages: [
            {
                role: "system",
                content: systemPrompt
            },
            {
                role: "user",
                content: userPrompt
            }
        ],

        temperature: 0.2,
        reasoning_effort: "low",
        max_completion_tokens: 512

    });

    const response =
        completion.choices[0]?.message?.content;

    if (!response?.trim()) {
        throw new Error("Empty AI response");
    }

    return response.trim();
};

module.exports = {
    generateAIResponse
};