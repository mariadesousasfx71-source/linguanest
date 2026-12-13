import { useEffect, useState } from "react";
import { api } from "@/lib/api";

const FALLBACK = ["English", "French", "Spanish", "German", "Italian", "Portuguese", "Hindi", "Japanese"];

// The language list comes from the API (server/src/lib/languages.js)
export function useLanguages() {
    const [languages, setLanguages] = useState(FALLBACK);
    useEffect(() => {
        api("/api/auth/languages")
            .then((d) => setLanguages(d.languages))
            .catch(() => {});
    }, []);
    return languages;
}
