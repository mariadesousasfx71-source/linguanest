import mongoose from "mongoose";

const citationSchema = new mongoose.Schema(
    { n: Number, documentId: String, title: String, page: Number, text: String },
    { _id: false }
);

const messageSchema = new mongoose.Schema(
    {
        role: { type: String, enum: ["user", "assistant"], required: true },
        content: { type: String, required: true },
        citations: { type: [citationSchema], default: [] },
    },
    { timestamps: true }
);

const conversationSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        title: { type: String, default: "New chat", trim: true },
        documentId: { type: mongoose.Schema.Types.ObjectId, ref: "Document", default: null }, // null = all documents
        messages: { type: [messageSchema], default: [] },
    },
    { timestamps: true }
);

export default mongoose.model("Conversation", conversationSchema);
