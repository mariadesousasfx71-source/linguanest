import { embed } from "ai";
import { embeddingModel, LIMITS } from "./ai.js";
import { userNamespace } from "./pinecone.js";

// Find the chunks most related to the question, in this user's namespace only.
// documentId limits the search to one document; null searches all of them.
export async function retrieve({ userId, question, documentId = null, topK = LIMITS.topK }) {
    const { embedding } = await embed({ model: embeddingModel, value: question });
    const res = await userNamespace(userId).query({
        vector: embedding,
        topK,
        includeMetadata: true,
        filter: documentId ? { documentId: { $eq: String(documentId) } } : undefined,
    });
    return (res.matches || [])
        .filter((m) => m.score >= LIMITS.minScore)
        .map((m, i) => ({
            n: i + 1,
            documentId: m.metadata.documentId,
            title: m.metadata.title,
            page: m.metadata.page,
            text: m.metadata.text,
            score: Number(m.score.toFixed(3)),
        }));
}
