import { Router } from "express";
import { streamText, pipeDataStreamToResponse } from "ai";
import Conversation from "../models/Conversation.js";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { aiLimiter } from "../middleware/rateLimit.js";
import { asyncHandler, httpError, isRateLimited, RATE_LIMIT_MESSAGE } from "../lib/http.js";
import { retrieve } from "../lib/rag.js";
import { chatSystemPrompt } from "../lib/prompts.js";
import { chatModel, LIMITS } from "../lib/ai.js";

const router = Router();

// POST /api/chat: called by useChat in the browser.
// 1. find the conversation (this user's only)  2. retrieve the most relevant chunks
// 3. send the citations first (a message annotation)  4. stream the answer  5. save both messages
router.post(
    "/",
    requireAuth,
    aiLimiter,
    asyncHandler(async (req, res) => {
        const { messages, conversationId, documentId } = req.body;
        if (!Array.isArray(messages) || !messages.length) throw httpError(400, "No message was sent");

        const conversation = await Conversation.findOne({ _id: conversationId, userId: req.userId });
        if (!conversation) throw httpError(404, "Conversation not found");

        const question = String(messages.at(-1).content || "").trim().slice(0, 2000);
        if (!question) throw httpError(400, "Type a question first");

        const user = await User.findById(req.userId);
        const sources = await retrieve({ userId: req.userId, question, documentId: documentId || null });
        const citations = sources.map(({ n, title, page, documentId: docId }) => ({ n, title, page, documentId: docId }));

        pipeDataStreamToResponse(res, {
            execute: async (dataStream) => {
                dataStream.writeMessageAnnotation({ citations });
                const result = streamText({
                    model: chatModel,
                    system: chatSystemPrompt(user, sources),
                    // memory: the last 10 messages only, to cap the cost
                    messages: messages.slice(-LIMITS.historyMessages).map(({ role, content }) => ({ role, content })),
                    maxTokens: LIMITS.chatMaxTokens,
                    temperature: 0.2,
                    onFinish: async ({ text }) => {
                        if (conversation.messages.length === 0 && conversation.title === "New chat") {
                            conversation.title = question.slice(0, 60);
                        }
                        conversation.messages.push(
                            { role: "user", content: question },
                            { role: "assistant", content: text, citations: sources }
                        );
                        await conversation.save();
                    },
                });
                result.mergeIntoDataStream(dataStream);
            },
            onError: (err) => {
                console.error("Chat stream failed:", err);
                if (isRateLimited(err)) return RATE_LIMIT_MESSAGE;
                return "Sorry, the answer could not be generated. Please try again.";
            },
        });
    })
);

export default router;
