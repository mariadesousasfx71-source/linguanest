import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        passwordHash: { type: String, required: true, select: false }, // never sent back by default
        targetLanguage: { type: String, default: "French" }, // the language being learned
        nativeLanguage: { type: String, default: "English" }, // explanations are given in this one
    },
    { timestamps: true }
);

// What the browser is allowed to see about a user
userSchema.methods.toPublic = function () {
    return {
        id: this.id,
        name: this.name,
        email: this.email,
        targetLanguage: this.targetLanguage,
        nativeLanguage: this.nativeLanguage,
    };
};

export default mongoose.model("User", userSchema);
