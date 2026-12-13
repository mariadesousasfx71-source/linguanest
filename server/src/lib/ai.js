import { openai } from "@ai-sdk/openai";

// Every model in one place, so the README's cost section matches the code
export const chatModel = openai("gpt-4o-mini");
export const embeddingModel = openai.embedding("text-embedding-3-small"); // 1536 dimensions
// whisper-1 (speech to text) is called in lib/whisper.js
export const speechModel = openai.speech("tts-1");

export const LIMITS = {
    chatMaxTokens: 600,
    voiceMaxTokens: 300,
    generateMaxTokens: 2000,
    agentMaxTokens: 800,
    historyMessages: 10, // chat memory sent to the model
    topK: 6, // chunks retrieved per question
    minScore: 0.3, // matches below this similarity are dropped
    ttsChars: 600,
};
