import { Router } from "express";
import { generateText } from "ai";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { uploadAudio } from "../middleware/upload.js";
import { aiLimiter } from "../middleware/rateLimit.js";
import { asyncHandler, httpError } from "../lib/http.js";
import { chatModel, LIMITS } from "../lib/ai.js";
import { transcribeAudio } from "../lib/whisper.js";
import { languageCode } from "../lib/languages.js";
import { retrieve } from "../lib/rag.js";
import { voiceSystemPrompt } from "../lib/prompts.js";
import { scorePronunciation } from "../lib/pronounce.js";
import { askBody } from "../lib/schemas.js";

const router = Router();
router.use(requireAuth, aiLimiter);

// Whisper: audio -> text. The language code stops Whisper "correcting" the learner into English.
async function speechToText(file, language) {
    try {
        return await transcribeAudio({ buffer: file.buffer, mimetype: file.mimetype, language: languageCode(language) });
    } catch (err) {
        console.error("Whisper failed:", err.message);
        throw httpError(503, "Voice is unavailable right now, you can type instead.");
    }
}

// POST /api/voice/transcribe  (multipart: audio, mode = "ask" | "pronounce")
// Ask mode: the learner speaks their own language; Pronounce mode: the target language.
router.post(
    "/transcribe",
    uploadAudio,
    asyncHandler(async (req, res) => {
        const user = await User.findById(req.userId);
        const language = req.body.mode === "pronounce" ? user.targetLanguage : user.nativeLanguage;
        const text = await speechToText(req.file, language);
        if (!text) throw httpError(422, "I didn't catch that. Please try again a little louder.");
        res.json({ text });
    })
);

// POST /api/voice/ask  { question, documentId? }: the same RAG as chat, but a short spoken answer
router.post(
    "/ask",
    asyncHandler(async (req, res) => {
        const { question, documentId } = askBody.parse(req.body);
        const user = await User.findById(req.userId);
        const sources = await retrieve({ userId: req.userId, question, documentId: documentId || null });
        const { text } = await generateText({
            model: chatModel,
            system: voiceSystemPrompt(user, sources),
            prompt: question,
            maxTokens: LIMITS.voiceMaxTokens,
            temperature: 0.2,
        });
        res.json({ answer: text, citations: sources.map(({ n, title, page }) => ({ n, title, page })) });
    })
);

// Text-to-speech is no longer done here: the browser speaks the answer itself
// (client/src/lib/speech.js, Web Speech API). Free, and no audio file to send.

// POST /api/voice/pronounce  (multipart: audio, expected)
// Whisper hears the learner in the target language; the score is matched words / expected words.
router.post(
    "/pronounce",
    uploadAudio,
    asyncHandler(async (req, res) => {
        const expected = String(req.body.expected || "").trim().slice(0, 300);
        if (!expected) throw httpError(400, "Choose a word or sentence to practise first");
        const user = await User.findById(req.userId);
        const heard = await speechToText(req.file, user.targetLanguage);
        if (!heard) throw httpError(422, "I didn't catch that. Please try again a little louder.");
        res.json({ expected, heard, ...scorePronunciation(expected, heard) });
    })
);

export default router;
