require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 5000;

app.listen(port, ()=>{
    console.log(`Server is running on port ${port}`);
})
const { GoogleGenerativeAI } = require('@google/generative-ai');
// Curly Braces { GoogleGenerativeAI } ka matlab hai: "Bhai pura toolbox mat do, bas usme se GoogleGenerativeAI wala tool nikaal ke mujhe de do."

// Initialize the Gemini client with the API key from environment variables
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
// Line 1: Tumne dukaan se Phone ka Dabba uthaya (Jisme charger, manual sab hai), aur usme se sirf Phone (Class) nikaal liya.
// Line 2: Tumne wo Phone switch on kiya apni SIM Card (API_KEY) laga ke. Ab wo phone (genAI) ready hai call lagane ke liye.

class LLMService {
    // class LLMService (Dukaan ka naam):
    // Javascript mein class ka matlab hai ek Blueprint ya template.
    // Hum ek "Service" bana rahe hain jo AI se related saare kaam (question poochna, chat karna) handle karegi. Isse code organized rehta hai.
    constructor() {
        // use gemini pro model for text
        this.model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    }
    // constructor ek special function hota hai jo sabse pehle chalta hai jab bhi hum is class ko use karte hain.
    // Jaise hi tumne new LLMService() bola, ye 
    // constructor
    // apne aap chal padega.
    // Iska kaam hai: Taiyaari karna. (Jaise dukan kholte hi sabse pehle shutter uthana aur light jalana).

    async getTextResponse(userPrompt) {
        try {
            const result = await this.model.generateContent(userPrompt);
            const response = await result.response;
            const text = response.text();

            return {
                success: true,
                response: text
            };
        } catch (error) {
            console.error('Gemini API Error:', error);
            return {
                success: false,
                error: error.message
            }
        }
    }

    async analyzeIntent(userCommand) {
        try {
            const prompt = `You are an AI assistant for a data analysis tool. Analyze the user's command and identify their intent.
        User Command: "${userCommand}"
        Response in JSON format with:
        {
          "intent" : "general_query | data_cleaning | visualisation |analysis",
          "action" : "specific action to take",
          "parameters" : {}
        }
        Examples: 
        - "clean this data" → intent: data_cleaning
        - "show me a bar chart" → intent: visualization
        - "what's the weather today?" → intent: general_query 
        `;

            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();

            // try to parse json from response
            const jsonMatch = text.match(/{[\s\S]*}/);
            if (jsonMatch) {
                return {
                    success: true,
                    intent: JSON.parse(jsonMatch[0])
                };
            }
            return {
                success: true,
                intent: { intent: "general_query", action: "response", parameters: {} }
            };
        } catch (error) {
            console.error('Intent Analysis Error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async chatWithContext(messages) {
        try {
            const chat = this.model.startChat({
                history: messages.slice(0, -1).map(msg => ({
                    role: msg.role === 'user' ? 'user' : 'model',
                    parts: [{ text: msg.content }]
                })),
                generationConfig: {
                    maxOutputTokens: 1000,
                },
            });

            const lastMessage = messages[messages.length - 1];
            const result = await chat.sendMessage(lastMessage.content);
            const response = await result.response;

            return {
                success: true,
                response: response.text()
};
        } catch (error) {
            console.error('Chat Error:', error);
            return {
                success: false,
                error: error.message
            }
        }
    }
}

module.exports = new LLMService();