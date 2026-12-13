import { Router } from "express";
import { generateObject } from "ai";
import FlashcardSet from "../models/FlashcardSet.js";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { aiLimiter } from "../middleware/rateLimit.js";
import { asyncHandler, httpError } from "../lib/http.js";
import { flashcardSetSchema, generateBody, cardReviewBody } from "../lib/schemas.js";
import { flashcardSystemPrompt } from "../lib/prompts.js";
import { chatModel, LIMITS } from "../lib/ai.js";
import { reviewCard, isDue } from "../lib/srs.js";
import { getMaterial } from "../services/material.js";

const router = Router();
router.use(requireAuth);

// POST /api/flashcards/generate  { documentId? , topic?, count? }
// The model fills flashcardSetSchema (Zod), so every card has the same checked shape.
router.post(
    "/generate",
    aiLimiter,
    asyncHandler(async (req, res) => {
        const body = generateBody.parse(req.body);
        const user = await User.findById(req.userId);
        const { chunks, doc } = await getMaterial(req.userId, body);

        // Words this learner already has cards for (from this document, or from any set when
        // using a topic), so a new set brings new words instead of repeating the same ones.
        const previous = await FlashcardSet.find(
            { userId: req.userId, ...(doc ? { documentId: doc._id } : {}) },
            { "cards.front": 1 }
        ).lean();
        const known = [...new Set(previous.flatMap((s) => s.cards.map((c) => c.front)))].slice(0, 60);
        const avoid = known.length
            ? `\n\nThe learner already has cards for: ${known.join(", ")}. Do NOT repeat these; choose different words and phrases from the material.`
            : "";

        const { object } = await generateObject({
            model: chatModel,
            schema: flashcardSetSchema,
            system: flashcardSystemPrompt(user),
            prompt: `Material:\n${chunks.map((c) => `(page ${c.page}) ${c.text}`).join("\n\n")}${avoid}\n\nMake exactly ${body.count} flashcards, no more and no fewer.`,
            maxTokens: LIMITS.generateMaxTokens,
            temperature: 0.7, // a little variety, so two sets from the same page are not identical
        });

        const set = await FlashcardSet.create({
            userId: req.userId,
            documentId: doc?._id || null,
            title: body.title || (doc ? `${doc.title} vocabulary` : `Topic: ${body.topic}`),
            cards: object.cards,
        });
        res.status(201).json({ set });
    })
);

// GET /api/flashcards: all sets, with how many cards are due now
router.get(
    "/",
    asyncHandler(async (req, res) => {
        const sets = await FlashcardSet.find({ userId: req.userId }).sort({ createdAt: -1 }).lean();
        const now = new Date();
        res.json({
            sets: sets.map((s) => ({ ...s, dueCount: s.cards.filter((c) => isDue(c, now)).length })),
        });
    })
);

// GET /api/flashcards/review: the review queue, every card with dueAt <= now, across all sets
router.get(
    "/review",
    asyncHandler(async (req, res) => {
        const sets = await FlashcardSet.find({ userId: req.userId }).lean();
        const now = new Date();
        const cards = sets.flatMap((s) =>
            s.cards.filter((c) => isDue(c, now)).map((c) => ({ ...c, setId: s._id, setTitle: s.title }))
        );
        cards.sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt));
        res.json({ cards });
    })
);

// GET /api/flashcards/:setId
router.get(
    "/:setId",
    asyncHandler(async (req, res) => {
        const set = await FlashcardSet.findOne({ _id: req.params.setId, userId: req.userId }).lean();
        if (!set) throw httpError(404, "Flashcard set not found");
        res.json({ set });
    })
);

// PATCH /api/flashcards/:setId/cards/:cardId  { known: true | false }
// Moves the card between Leitner boxes and sets its next review date.
router.patch(
    "/:setId/cards/:cardId",
    asyncHandler(async (req, res) => {
        const { known } = cardReviewBody.parse(req.body);
        const set = await FlashcardSet.findOne({ _id: req.params.setId, userId: req.userId });
        if (!set) throw httpError(404, "Flashcard set not found");
        const card = set.cards.id(req.params.cardId);
        if (!card) throw httpError(404, "Card not found");
        reviewCard(card, known);
        await set.save();
        res.json({ card });
    })
);

// DELETE /api/flashcards/:setId
router.delete(
    "/:setId",
    asyncHandler(async (req, res) => {
        const result = await FlashcardSet.deleteOne({ _id: req.params.setId, userId: req.userId });
        if (!result.deletedCount) throw httpError(404, "Flashcard set not found");
        res.json({ ok: true });
    })
);

export default router;

