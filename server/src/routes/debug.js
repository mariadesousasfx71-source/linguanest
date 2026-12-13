import { Router } from "express";
import Quiz from "../models/Quiz.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler, httpError } from "../lib/http.js";
import { chatModel } from "../lib/ai.js";

const router = Router();

// GET /api/debug/raw/:quizId: the model's raw structured JSON for a quiz (owner only).
// Used in Q&A to show the output before the UI renders it.
router.get(
    "/raw/:quizId",
    requireAuth,
    asyncHandler(async (req, res) => {
        const quiz = await Quiz.findOne({ _id: req.params.quizId, userId: req.userId }).select("+raw").lean();
        if (!quiz) throw httpError(404, "Quiz not found");
        res.json({ quizId: quiz._id, model: chatModel.modelId, schema: "quizSchema (lib/schemas.js)", raw: quiz.raw });
    })
);

export default router;
