import { createGroq } from "@ai-sdk/groq";
import { google } from "@ai-sdk/google";
import { env } from "../config/env.js";

// Every model in one place, so the README's cost section matches the code.
// Free tiers, no card needed:
//   - Groq: chat, flashcards, quizzes, the agent (and Whisper, in lib/whisper.js)
//   - Google Gemini: embeddings for the RAG pipeline
//   - Text-to-speech runs in the browser (client/src/lib/speech.js), so it costs nothing

// gpt-oss models "think" before answering, and the thinking uses up tokens.
// This small fetch wrapper asks Groq for low reasoning effort on every request:
// faster answers and less of the free per-minute token limit used.
const groq = createGroq({
    fetch: async (url, options) => {
        if (options?.body && typeof options.body === "string") {
            const body = JSON.parse(options.body);
            body.reasoning_effort = "low";
            options = { ...options, body: JSON.stringify(body) };
        }
        return fetch(url, options);
    },
});

export const chatModel = groq(env.CHAT_MODEL); // default: openai/gpt-oss-120b (set in config/env.js)

// 768 dimensions: the Pinecone index must have the same size (scripts/create-index.js)
export const EMBEDDING_DIMENSIONS = 768;
export const embeddingModel = google.textEmbeddingModel("gemini-embedding-001", {
    outputDimensionality: EMBEDDING_DIMENSIONS,
});

export const LIMITS = {
    // Higher than before because the model's short "thinking" also counts as tokens
    // Groq's free tier allows about 8,000 tokens a minute, so every request stays well under that
    chatMaxTokens: 1200,
    voiceMaxTokens: 600,
    generateMaxTokens: 2500,
    agentMaxTokens: 1500,
    materialChunks: 12, // chunks sent to make flashcards or a quiz (~3,000 tokens)
    historyMessages: 10, // chat memory sent to the model
    topK: 6, // chunks retrieved per question
    minScore: 0.3, // matches below this similarity are dropped
};
