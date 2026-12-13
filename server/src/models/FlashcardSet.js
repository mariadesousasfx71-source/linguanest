import mongoose from "mongoose";

const cardSchema = new mongoose.Schema({
    front: { type: String, required: true }, // word or phrase in the target language
    back: { type: String, required: true }, // meaning in the learner's language
    example: { type: String, default: "" },
    partOfSpeech: { type: String, default: "other" },
    page: { type: Number, default: null },
    // Spaced repetition (Leitner boxes 1-5)
    box: { type: Number, default: 1, min: 1, max: 5 },
    dueAt: { type: Date, default: Date.now },
    known: { type: Boolean, default: false },
    lastReviewedAt: { type: Date, default: null },
});

const flashcardSetSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        documentId: { type: mongoose.Schema.Types.ObjectId, ref: "Document", default: null },
        title: { type: String, required: true, trim: true },
        cards: { type: [cardSchema], default: [] },
    },
    { timestamps: true }
);

export default mongoose.model("FlashcardSet", flashcardSetSchema);
