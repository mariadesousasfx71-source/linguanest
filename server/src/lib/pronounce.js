// Pronunciation score: compares what Whisper heard with the expected phrase, word by word.
// Honest limit: this measures whether Whisper understood the learner, not accent quality.
const normalize = (s) =>
    s
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "") // remove accents
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s']/gu, " ") // remove punctuation
        .replace(/'/g, " ")
        .split(/\s+/)
        .filter(Boolean);

export function scorePronunciation(expected, heard) {
    const expectedWords = expected.split(/\s+/).filter(Boolean);
    const heardSet = new Map();
    for (const w of normalize(heard)) heardSet.set(w, (heardSet.get(w) || 0) + 1);

    const words = expectedWords.map((word) => {
        const parts = normalize(word);
        const ok = parts.length > 0 && parts.every((p) => (heardSet.get(p) || 0) > 0);
        if (ok) parts.forEach((p) => heardSet.set(p, heardSet.get(p) - 1));
        return { word, ok };
    });
    const matched = words.filter((w) => w.ok).length;
    return { words, matched, total: words.length, score: words.length ? Math.round((matched / words.length) * 100) : 0 };
}
