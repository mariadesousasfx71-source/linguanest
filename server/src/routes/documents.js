import { Router } from "express";
import Document from "../models/Document.js";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { uploadPdf } from "../middleware/upload.js";
import { aiLimiter } from "../middleware/rateLimit.js";
import { asyncHandler, httpError } from "../lib/http.js";
import { processDocument, deleteDocumentVectors } from "../services/ingest.js";

const router = Router();
router.use(requireAuth); // every route below needs a login, and uses req.userId

// GET /api/documents: this user's documents, newest first
router.get(
    "/",
    asyncHandler(async (req, res) => {
        const documents = await Document.find({ userId: req.userId }).sort({ createdAt: -1 }).lean();
        res.json({ documents });
    })
);

// POST /api/documents: upload a PDF (field "file", optional "title" and "language")
// Answers 201 straight away with status "processing", then processes in the background.
router.post(
    "/",
    aiLimiter,
    uploadPdf,
    asyncHandler(async (req, res) => {
        const user = await User.findById(req.userId);
        const title = (req.body.title || req.file.originalname.replace(/\.pdf$/i, "")).trim().slice(0, 100);
        const doc = await Document.create({
            userId: req.userId,
            title: title || "Untitled",
            fileName: req.file.originalname,
            size: req.file.size,
            language: (req.body.language || user.targetLanguage).slice(0, 40),
        });
        res.status(201).json({ document: doc });
        processDocument(doc, req.file.buffer); // not awaited: the browser polls GET /api/documents
    })
);

// GET /api/documents/:id
router.get(
    "/:id",
    asyncHandler(async (req, res) => {
        const document = await Document.findOne({ _id: req.params.id, userId: req.userId }).lean();
        if (!document) throw httpError(404, "Document not found");
        res.json({ document });
    })
);

// DELETE /api/documents/:id: deletes its vectors in Pinecone, then the record
router.delete(
    "/:id",
    asyncHandler(async (req, res) => {
        const doc = await Document.findOne({ _id: req.params.id, userId: req.userId });
        if (!doc) throw httpError(404, "Document not found");
        await deleteDocumentVectors(doc);
        await doc.deleteOne();
        res.json({ ok: true });
    })
);

export default router;
