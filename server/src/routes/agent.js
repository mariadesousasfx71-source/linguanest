import { Router } from "express";
import { streamText } from "ai";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { aiLimiter } from "../middleware/rateLimit.js";
import { asyncHandler, httpError, isRateLimited, RATE_LIMIT_MESSAGE } from "../lib/http.js";
import { chatModel, LIMITS } from "../lib/ai.js";
import { makeTools } from "../lib/agentTools.js";
import { agentSystemPrompt } from "../lib/prompts.js";
import { todayString } from "../lib/dates.js";

const router = Router();

// POST /api/agent: the study-plan agent. The model may call the tools several times in a row
// (maxSteps: 12), e.g. get_schedule -> get_due_flashcards -> create_study_task x 7 -> reply.
// The tool calls stream to the browser, which shows each one as a card.
router.post(
    "/",
    requireAuth,
    aiLimiter,
    asyncHandler(async (req, res) => {
        const { messages, today: clientToday } = req.body;
        if (!Array.isArray(messages) || !messages.length) throw httpError(400, "No message was sent");

        // The learner's own date (the browser knows their time zone); fall back to the server's
        const today = /^\d{4}-\d{2}-\d{2}$/.test(clientToday || "") ? clientToday : todayString();
        const user = await User.findById(req.userId);

        const result = streamText({
            model: chatModel,
            system: agentSystemPrompt(user, today),
            messages: messages.slice(-LIMITS.historyMessages),
            tools: makeTools(req.userId, today),
            maxSteps: 12,
            maxTokens: LIMITS.agentMaxTokens,
            // A long plan can hit the free tier's per-minute limit; wait and retry (2s, 4s, 8s...) instead of failing
            maxRetries: 5,
            temperature: 0.2,
        });

        result.pipeDataStreamToResponse(res, {
            getErrorMessage: (err) => {
                console.error("Agent failed:", err);
                if (isRateLimited(err)) return RATE_LIMIT_MESSAGE;
                return "Sorry, the planner could not finish. Please try again.";
            },
        });
    })
);

export default router;
