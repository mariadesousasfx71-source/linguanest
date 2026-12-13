import { Router } from "express";
import StudyTask from "../models/StudyTask.js";
import Document from "../models/Document.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler, httpError } from "../lib/http.js";
import { taskBody, taskPatchBody } from "../lib/schemas.js";
import { toDay } from "../lib/dates.js";

const router = Router();
router.use(requireAuth);

const checkDocument = async (userId, documentId) => {
    if (documentId && !(await Document.exists({ _id: documentId, userId }))) throw httpError(404, "Document not found");
};

// GET /api/tasks?from=YYYY-MM-DD&to=YYYY-MM-DD: the Plan page
router.get(
    "/",
    asyncHandler(async (req, res) => {
        const filter = { userId: req.userId };
        const { from, to } = req.query;
        if (from || to) {
            filter.date = {};
            if (from) filter.date.$gte = toDay(String(from));
            if (to) filter.date.$lte = toDay(String(to));
        }
        const tasks = await StudyTask.find(filter).sort({ date: 1, createdAt: 1 }).lean();
        res.json({ tasks });
    })
);

// POST /api/tasks: a task added by hand
router.post(
    "/",
    asyncHandler(async (req, res) => {
        const body = taskBody.parse(req.body);
        await checkDocument(req.userId, body.documentId);
        const task = await StudyTask.create({ ...body, date: toDay(body.date), userId: req.userId, source: "manual" });
        res.status(201).json({ task });
    })
);

// PATCH /api/tasks/:id: tick done, edit title, date or minutes
router.patch(
    "/:id",
    asyncHandler(async (req, res) => {
        const changes = taskPatchBody.parse(req.body);
        await checkDocument(req.userId, changes.documentId);
        if (changes.date) changes.date = toDay(changes.date);
        const task = await StudyTask.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, changes, { new: true });
        if (!task) throw httpError(404, "Task not found");
        res.json({ task });
    })
);

// DELETE /api/tasks/:id
router.delete(
    "/:id",
    asyncHandler(async (req, res) => {
        const result = await StudyTask.deleteOne({ _id: req.params.id, userId: req.userId });
        if (!result.deletedCount) throw httpError(404, "Task not found");
        res.json({ ok: true });
    })
);

export default router;
