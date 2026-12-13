import Document from "../models/Document.js";
import { httpError } from "../lib/http.js";
import { retrieve } from "../lib/rag.js";
import { fetchDocumentChunks } from "./ingest.js";
import { LIMITS } from "../lib/ai.js";

// The material flashcards and quizzes are made from:
// - a documentId: chunks spread across that document (it must be this user's, and ready)
// - a topic: the chunks retrieved for that topic from all of the user's documents
export async function getMaterial(userId, { documentId, topic }) {
    let doc = null;
    let chunks;
    if (documentId) {
        doc = await Document.findOne({ _id: documentId, userId });
        if (!doc) throw httpError(404, "Document not found");
        if (doc.status !== "ready") throw httpError(409, "This document is still processing. Try again in a moment.");
        chunks = await fetchDocumentChunks(doc, LIMITS.materialChunks);
    } else {
        chunks = await retrieve({ userId, question: topic, topK: LIMITS.materialChunks });
    }
    if (!chunks.length) {
        throw httpError(422, "No material found for that. Upload a document or try another topic.");
    }
    return { doc, chunks };
}
