// The languages a learner can pick. The code is the ISO-639-1 code Whisper expects,
// so it does not "correct" a French learner's speech into English.
export const LANGUAGES = {
    English: "en",
    French: "fr",
    Spanish: "es",
    German: "de",
    Italian: "it",
    Portuguese: "pt",
    Dutch: "nl",
    Russian: "ru",
    Japanese: "ja",
    Korean: "ko",
    Chinese: "zh",
    Arabic: "ar",
    Hindi: "hi",
    Marathi: "mr",
    Konkani: "kok", // Whisper has no Konkani model; see languageCode()
    Turkish: "tr",
    Greek: "el",
    Swedish: "sv",
    Polish: "pl",
};

export const LANGUAGE_NAMES = Object.keys(LANGUAGES);

// Whisper only accepts 2-letter codes; for anything else let it detect the language
export function languageCode(name) {
    const code = LANGUAGES[name];
    return code && code.length === 2 ? code : undefined;
}
