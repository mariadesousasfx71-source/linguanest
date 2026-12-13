import mongoose from "mongoose";

export const TASK_TYPES = ["new_words", "review", "quiz", "speaking", "reading"];

const studyTaskSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        title: { type: String, required: true, trim: true },
        type: { type: String, enum: TASK_TYPES, required: true },
        date: { type: Date, required: true, index: true },
        minutes: { type: Number, required: true, min: 5, max: 120 },
        documentId: { type: mongoose.Schema.Types.ObjectId, ref: "Document", default: null },
        done: { type: Boolean, default: false },
        source: { type: String, enum: ["agent", "manual"], default: "manual" },
    },
    { timestamps: true }
);

export default mongoose.model("StudyTask", studyTaskSchema);
