import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
    {
        type: { type: String, enum: ["vocabulary_recall", "sentence_completion", "translation"], required: true },
        prompt: { type: String, required: true },
        options: { type: [String], required: true },
        correctIndex: { type: Number, required: true, min: 0, max: 3 },
        explanation: { type: String, default: "" },
    },
    { _id: false }
);

const quizSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        documentId: { type: mongoose.Schema.Types.ObjectId, ref: "Document", default: null },
        title: { type: String, required: true, trim: true },
        questions: { type: [questionSchema], default: [] },
        raw: { type: mongoose.Schema.Types.Mixed, select: false }, // the model's raw JSON, shown in Q&A
    },
    { timestamps: true }
);

export default mongoose.model("Quiz", quizSchema);
