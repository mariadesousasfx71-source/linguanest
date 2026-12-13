// Chunking for language material.
// Size ~1,000 characters with 200 overlap, cut at sentence ends, never across pages.
// Why: a vocabulary table or one grammar rule with its examples is short and dense, so
// small chunks keep one idea each and retrieval stays precise; the overlap stops a rule
// and its example being cut apart.
export const CHUNK_SIZE = 1000;
export const CHUNK_OVERLAP = 200;

// Split a page into sentences (keeps the punctuation). Long "sentences" such as word lists
// without full stops are cut further so no piece is bigger than one chunk.
function sentences(text) {
    const parts = text.match(/[^.!?。！？]+[.!?。！？]+["'»”)]*\s*|[^.!?。！？]+$/g) || [text];
    return parts.flatMap((s) => {
        if (s.length <= CHUNK_SIZE) return [s];
        const pieces = [];
        for (let i = 0; i < s.length; i += CHUNK_SIZE - CHUNK_OVERLAP) pieces.push(s.slice(i, i + CHUNK_SIZE));
        return pieces;
    });
}

export function chunkPages(pages) {
    const chunks = [];
    for (const { page, text } of pages) {
        let current = "";
        for (const sentence of sentences(text)) {
            if (current && (current + sentence).length > CHUNK_SIZE) {
                chunks.push({ page, text: current.trim() });
                // start the next chunk with the last ~200 characters of this one (overlap)
                const tail = current.slice(-CHUNK_OVERLAP);
                const cut = tail.indexOf(" ");
                current = (cut >= 0 ? tail.slice(cut + 1) : tail) + sentence;
            } else {
                current += sentence;
            }
        }
        if (current.trim()) chunks.push({ page, text: current.trim() });
    }
    return chunks;
}
