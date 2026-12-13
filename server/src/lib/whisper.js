import { env } from "../config/env.js";

// Speech to text with Whisper (whisper-large-v3), hosted free by Groq.
// Groq uses the same request format as OpenAI's Whisper API, so only the address, key and model change.
// Why not the AI SDK's experimental_transcribe here: it sends the file as "audio" with no
// extension and cannot recognise webm, which is what Chrome and Edge record. Whisper then
// refuses the file. Sending it ourselves with a real file name (recording.webm) fixes that.
const EXTENSIONS = {
    "audio/webm": "webm",
    "video/webm": "webm",
    "audio/ogg": "ogg",
    "audio/mp4": "mp4",
    "audio/x-m4a": "m4a",
    "audio/m4a": "m4a",
    "audio/aac": "m4a",
    "audio/mpeg": "mp3",
    "audio/mp3": "mp3",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
};

export async function transcribeAudio({ buffer, mimetype, language }) {
    const type = (mimetype || "audio/webm").split(";")[0];
    const form = new FormData();
    form.append("model", "whisper-large-v3");
    form.append("file", new Blob([buffer], { type }), `recording.${EXTENSIONS[type] || "webm"}`);
    if (language) form.append("language", language); // e.g. "fr": stops Whisper "correcting" into English

    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.GROQ_API_KEY}` },
        body: form,
    });
    if (!res.ok) {
        const detail = await res.text().catch(() => "");
        throw new Error(`Whisper error ${res.status}: ${detail.slice(0, 200)}`);
    }
    const data = await res.json();
    return (data.text || "").trim();
}
