import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// shadcn/ui helper: joins class names and lets later Tailwind classes win
export function cn(...inputs) {
    return twMerge(clsx(inputs));
}

export const formatDate = (d) =>
    new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export const formatSize = (bytes) =>
    bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;

// The learner's own date as YYYY-MM-DD (not UTC), for the planner
export const localDate = (d = new Date()) => {
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const addDays = (yyyyMmDd, n) => {
    const d = new Date(`${yyyyMmDd}T12:00:00`);
    d.setDate(d.getDate() + n);
    return localDate(d);
};

// useChat gives the server's JSON error as text: show its "error" field
export function readStreamError(error, fallback = "The answer could not be generated.") {
    try {
        return JSON.parse(error.message).error || fallback;
    } catch {
        return error?.message || fallback;
    }
}
