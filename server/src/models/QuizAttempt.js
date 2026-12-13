import mongoose from "mongoose";

const quizAttemptSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        quizId: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz", required: true, index: true },
        answers: { type: [Number], required: true }, // chosen option index per question (-1 = skipped)
        score: { type: Number, required: true },
        total: { type: Number, required: true },
    },
    { timestamps: true }
);

export default mongoose.model("QuizAttempt", quizAttemptSchema);
