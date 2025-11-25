import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ENV } from "./env";

// Create LLM factory functions
export const createQuickThinkingLLM = () =>
    new ChatGoogleGenerativeAI({
        model: "gemini-2.0-flash-lite",
        temperature: 0.3,
        maxOutputTokens: 8192,
        apiKey: ENV.GOOGLE_GENAI_API_KEY,
    });

export const createDeepThinkingLLM = () =>
    new ChatGoogleGenerativeAI({
        model: "gemini-2.0-flash-lite",
        temperature: 0.7,
        maxOutputTokens: 8192,
        apiKey: ENV.GOOGLE_GENAI_API_KEY,
    });