import { Router } from "express";
import { generateObject } from "ai";
import Quiz from "../models/Quiz.js";
import QuizAttempt from "../models/QuizAttempt.js";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { aiLimiter } from "../middleware/rateLimit.js";
import { asyncHandler, httpError } from "../lib/http.js";
import { quizSchema, generateBody, attemptBody } from "../lib/schemas.js";
import { quizSystemPrompt } from "../lib/prompts.js";
import { chatModel, LIMITS } from "../lib/ai.js";
import { getMaterial } from "../services/material.js";

const router = Router();
router.use(requireAuth);

// The browser never gets the answers before the learner answers
const withoutAnswers = (quiz) => ({
    ...quiz,
    questions: quiz.questions.map(({ type, prompt, options }) => ({ type, prompt, options })),
});

// POST /api/quizzes/generate  { documentId? , topic?, count? (5-10) }
router.post(
    "/generate",
    aiLimiter,
    asyncHandler(async (req, res) => {
        const body = generateBody.parse(req.body);
        const count = Math.min(body.count, 10);
        const user = await User.findById(req.userId);
        const { chunks, doc } = await getMaterial(req.userId, body);

        const { object } = await generateObject({
            model: chatModel,
            schema: quizSchema,
            system: quizSystemPrompt(user),
            prompt: `Material:\n${chunks.map((c) => `(page ${c.page}) ${c.text}`).join("\n\n")}\n\nWrite ${count} questions.`,
            maxTokens: LIMITS.generateMaxTokens,
            temperature: 0.3,
        });

        const quiz = await Quiz.create({
            userId: req.userId,
            documentId: doc?._id || null,
            title: body.title || (doc ? `${doc.title} quiz` : `Quiz: ${body.topic}`),
            questions: object.questions,
            raw: object, // kept for GET /api/debug/raw/:quizId
        });
        res.status(201).json({ quiz: withoutAnswers(quiz.toObject()) });
    })
);

// GET /api/quizzes
router.get(
    "/",
    asyncHandler(async (req, res) => {
        const quizzes = await Quiz.find({ userId: req.userId }).sort({ createdAt: -1 }).lean();
        res.json({ quizzes: quizzes.map(withoutAnswers) });
    })
);

// GET /api/quizzes/attempts: history of every attempt, newest first
router.get(
    "/attempts",
    asyncHandler(async (req, res) => {
        const attempts = await QuizAttempt.find({ userId: req.userId })
            .sort({ createdAt: -1 })
            .limit(50)
            .populate({ path: "quizId", select: "title" })
            .lean();
        res.json({
            attempts: attempts.map((a) => ({
                _id: a._id,
                quizId: a.quizId?._id,
                quizTitle: a.quizId?.title || "Deleted quiz",
                score: a.score,
                total: a.total,
                createdAt: a.createdAt,
            })),
        });
    })
);

// GET /api/quizzes/:id
router.get(
    "/:id",
    asyncHandler(async (req, res) => {
        const quiz = await Quiz.findOne({ _id: req.params.id, userId: req.userId }).lean();
        if (!quiz) throw httpError(404, "Quiz not found");
        res.json({ quiz: withoutAnswers(quiz) });
    })
);

// POST /api/quizzes/:id/check  { index, answer }: checks ONE answer, so the UI can lock it
// and show right/wrong with the explanation straight away
router.post(
    "/:id/check",
    asyncHandler(async (req, res) => {
        const quiz = await Quiz.findOne({ _id: req.params.id, userId: req.userId }).lean();
        if (!quiz) throw httpError(404, "Quiz not found");
        const q = quiz.questions[Number(req.body.index)];
        if (!q) throw httpError(400, "No such question");
        res.json({ correct: Number(req.body.answer) === q.correctIndex, correctIndex: q.correctIndex, explanation: q.explanation });
    })
);

// POST /api/quizzes/:id/attempts  { answers: [2, 0, -1, ...] }
// The SERVER scores it: a score sent by the browser is never trusted.
router.post(
    "/:id/attempts",
    asyncHandler(async (req, res) => {
        const { answers } = attemptBody.parse(req.body);
        const quiz = await Quiz.findOne({ _id: req.params.id, userId: req.userId }).lean();
        if (!quiz) throw httpError(404, "Quiz not found");
        if (answers.length !== quiz.questions.length) throw httpError(400, "Answer every question before finishing");

        const score = quiz.questions.reduce((n, q, i) => n + (answers[i] === q.correctIndex ? 1 : 0), 0);
        const attempt = await QuizAttempt.create({
            userId: req.userId,
            quizId: quiz._id,
            answers,
            score,
            total: quiz.questions.length,
        });
        res.status(201).json({
            attempt,
            results: quiz.questions.map((q, i) => ({
                correct: answers[i] === q.correctIndex,
                correctIndex: q.correctIndex,
                explanation: q.explanation,
            })),
        });
    })
);

// DELETE /api/quizzes/:id (and its attempts)
router.delete(
    "/:id",
    asyncHandler(async (req, res) => {
        const result = await Quiz.deleteOne({ _id: req.params.id, userId: req.userId });
        if (!result.deletedCount) throw httpError(404, "Quiz not found");
        await QuizAttempt.deleteMany({ quizId: req.params.id, userId: req.userId });
        res.json({ ok: true });
    })
);

export default router;
