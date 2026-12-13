import { Router } from "express";
import Conversation from "../models/Conversation.js";
import Document from "../models/Document.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler, httpError } from "../lib/http.js";
import { conversationBody } from "../lib/schemas.js";

const router = Router();
router.use(requireAuth);

// GET /api/conversations: the sidebar list (no messages, to keep it light)
router.get(
    "/",
    asyncHandler(async (req, res) => {
        const conversations = await Conversation.find({ userId: req.userId }, { messages: 0 })
            .sort({ updatedAt: -1 })
            .lean();
        res.json({ conversations });
    })
);

// POST /api/conversations: a new, empty chat (optionally scoped to one document)
router.post(
    "/",
    asyncHandler(async (req, res) => {
        const { title, documentId } = conversationBody.parse(req.body || {});
        if (documentId && !(await Document.exists({ _id: documentId, userId: req.userId }))) {
            throw httpError(404, "Document not found");
        }
        const conversation = await Conversation.create({
            userId: req.userId,
            title: title || "New chat",
            documentId: documentId || null,
        });
        res.status(201).json({ conversation });
    })
);

// GET /api/conversations/:id: with its messages. Another user's id gets 404, not 403.
router.get(
    "/:id",
    asyncHandler(async (req, res) => {
        const conversation = await Conversation.findOne({ _id: req.params.id, userId: req.userId }).lean();
        if (!conversation) throw httpError(404, "Conversation not found");
        res.json({ conversation });
    })
);

// PATCH /api/conversations/:id: rename or change the document scope
router.patch(
    "/:id",
    asyncHandler(async (req, res) => {
        const changes = conversationBody.parse(req.body || {});
        const conversation = await Conversation.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, changes, {
            new: true,
            projection: { messages: 0 },
        });
        if (!conversation) throw httpError(404, "Conversation not found");
        res.json({ conversation });
    })
);

// DELETE /api/conversations/:id
router.delete(
    "/:id",
    asyncHandler(async (req, res) => {
        const result = await Conversation.deleteOne({ _id: req.params.id, userId: req.userId });
        if (!result.deletedCount) throw httpError(404, "Conversation not found");
        res.json({ ok: true });
    })
);

export default router;
