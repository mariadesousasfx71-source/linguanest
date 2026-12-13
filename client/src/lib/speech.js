import { api } from "@/lib/api";

let current = null;

// Text-to-speech through the API (tts-1). Resolves when playback ends.
export async function speak(text) {
    const res = await api("/api/voice/speak", { method: "POST", body: { text }, raw: true });
    const url = URL.createObjectURL(await res.blob());
    stopSpeaking();
    current = new Audio(url);
    await new Promise((resolve, reject) => {
        current.onended = resolve;
        current.onerror = () => reject(new Error("The audio could not be played"));
        current.play().catch(reject);
    });
    URL.revokeObjectURL(url);
}

export function stopSpeaking() {
    if (current) {
        current.pause();
        current = null;
    }
}
