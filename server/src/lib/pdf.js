import { extractText, getDocumentProxy } from "unpdf";

// Read the text page by page, so every chunk (and every citation) knows its page number
export async function readPdfPages(buffer) {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { totalPages, text } = await extractText(pdf, { mergePages: false }); // one string per page
    const pages = text
        .map((t, i) => ({ page: i + 1, text: t.replace(/\s+/g, " ").trim() }))
        .filter((p) => p.text);
    return { totalPages, pages };
}
