// Text-to-speech in the browser (Web Speech API): free, no API call, no audio file.
// The browser uses the voices installed on the device, so a French phrase is read by a
// French voice when one exists. Resolves when the speaking ends.

// Language name (as stored on the user) -> BCP-47 tag the browser understands
const LANG_TAGS = {
    English: "en-GB",
    French: "fr-FR",
    Spanish: "es-ES",
    German: "de-DE",
    Italian: "it-IT",
    Portuguese: "pt-PT",
    Dutch: "nl-NL",
    Russian: "ru-RU",
    Japanese: "ja-JP",
    Korean: "ko-KR",
    Chinese: "zh-CN",
    Arabic: "ar-SA",
    Hindi: "hi-IN",
    Marathi: "mr-IN",
    Konkani: "kok-IN",
    Turkish: "tr-TR",
    Greek: "el-GR",
    Swedish: "sv-SE",
    Polish: "pl-PL",
};

const MAX_CHARS = 600; // long answers are cut, like the old server limit

// Voices load a moment after the page opens in Chrome, so wait for them once
function loadVoices() {
    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    if (voices.length) return Promise.resolve(voices);
    return new Promise((resolve) => {
        const done = () => resolve(synth.getVoices());
        synth.addEventListener("voiceschanged", done, { once: true });
        setTimeout(done, 1500); // some browsers never fire the event
    });
}

export async function speak(text, language = "English") {
    if (!("speechSynthesis" in window)) throw new Error("This browser cannot speak. Try Chrome or Edge.");
    stopSpeaking();

    const tag = LANG_TAGS[language] || "en-GB";
    const voices = await loadVoices();
    const prefix = tag.split("-")[0];
    // Best match first: exact tag (fr-FR), then any voice for the language (fr-CA, fr-BE...)
    const voice = voices.find((v) => v.lang === tag) || voices.find((v) => v.lang?.toLowerCase().startsWith(prefix));

    const utterance = new SpeechSynthesisUtterance(String(text).slice(0, MAX_CHARS));
    utterance.lang = tag;
    if (voice) utterance.voice = voice;
    utterance.rate = 0.95; // a little slower: easier for learners to follow

    await new Promise((resolve, reject) => {
        utterance.onend = resolve;
        utterance.onerror = (e) => (e.error === "interrupted" || e.error === "canceled" ? resolve() : reject(new Error("The voice could not be played")));
        window.speechSynthesis.speak(utterance);
    });
}

export function stopSpeaking() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}
