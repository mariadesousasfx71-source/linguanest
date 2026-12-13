import { embedMany } from "ai";
import Document from "../models/Document.js";
import { embeddingModel } from "../lib/ai.js";
import { userNamespace } from "../lib/pinecone.js";
import { readPdfPages } from "../lib/pdf.js";
import { chunkPages } from "../lib/chunk.js";

const BATCH = 100; // embeddings and upserts are sent 100 at a time

// The whole pipeline for one uploaded PDF:
// read pages -> chunk -> embed -> store in Pinecone under the user's namespace -> mark ready.
// Runs in the background after the upload route has already answered 201.
export async function processDocument(doc, buffer) {
    try {
        const { totalPages, pages } = await readPdfPages(buffer);
        if (!pages.length) throw new Error("No text found. Is this a scanned PDF? Upload a PDF with selectable text.");

        const chunks = chunkPages(pages);
        const ns = userNamespace(doc.userId);

        for (let start = 0; start < chunks.length; start += BATCH) {
            const batch = chunks.slice(start, start + BATCH);
            const { embeddings } = await embedMany({ model: embeddingModel, values: batch.map((c) => c.text) });
            const records = batch.map((c, i) => ({
                id: `${doc.id}-${start + i}`, // predictable ids make delete easy
                values: embeddings[i],
                metadata: { documentId: doc.id, title: doc.title, page: c.page, text: c.text },
            }));
            await ns.upsert(records);
        }

        doc.pageCount = totalPages;
        doc.chunkCount = chunks.length;
        doc.status = "ready";
        doc.error = "";
        await doc.save();
    } catch (err) {
        console.error(`Processing failed for document ${doc.id}:`, err.message);
        await Document.updateOne({ _id: doc._id }, { status: "failed", error: err.message.slice(0, 300) });
    }
}

// Delete every vector of a document (ids are "<docId>-0" ... "<docId>-<n-1>")
export async function deleteDocumentVectors(doc) {
    if (!doc.chunkCount) return;
    const ids = Array.from({ length: doc.chunkCount }, (_, i) => `${doc.id}-${i}`);
    const ns = userNamespace(doc.userId);
    for (let i = 0; i < ids.length; i += 1000) await ns.deleteMany(ids.slice(i, i + 1000));
}

// The chunks of one document, read back from Pinecone in page order (for flashcards and quizzes)
export async function fetchDocumentChunks(doc, max = 30) {
    const count = Math.min(doc.chunkCount, max);
    if (!count) return [];
    // Spread the picks over the whole document, not just the first pages
    const step = doc.chunkCount / count;
    const ids = Array.from({ length: count }, (_, i) => `${doc.id}-${Math.floor(i * step)}`);
    const res = await userNamespace(doc.userId).fetch(ids);
    return ids
        .map((id) => res.records?.[id]?.metadata)
        .filter(Boolean)
        .map((m) => ({ page: m.page, text: m.text, title: m.title }));
}
