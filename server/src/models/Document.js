import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        title: { type: String, required: true, trim: true },
        fileName: { type: String, required: true },
        size: { type: Number, required: true }, // bytes
        language: { type: String, required: true }, // the language the material teaches
        pageCount: { type: Number, default: 0 },
        chunkCount: { type: Number, default: 0 },
        status: { type: String, enum: ["processing", "ready", "failed"], default: "processing" },
        error: { type: String, default: "" },
    },
    { timestamps: true }
);

export default mongoose.model("Document", documentSchema);
