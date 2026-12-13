import { ZodError } from "zod";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { isRateLimited, RATE_LIMIT_MESSAGE } from "../lib/http.js";

// Unknown API address
export function notFound(req, res) {
    res.status(404).json({ error: "Not found" });
}

// The last stop for every error: a clear message, and no stack trace in production
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
    if (err instanceof ZodError) {
        return res.status(400).json({ error: err.issues.map((i) => i.message).join(". ") });
    }
    if (err instanceof mongoose.Error.CastError) {
        return res.status(404).json({ error: "Not found" }); // a malformed id is treated like a missing item
    }
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ error: "The request body is not valid JSON" });
    }

    if (isRateLimited(err)) {
        return res.status(429).json({ error: RATE_LIMIT_MESSAGE }); // Groq or Gemini free-tier limit
    }

    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({
        error: err.expose || status < 500 ? err.message : "Something went wrong. Please try again.",
        ...(env.NODE_ENV !== "production" && status >= 500 ? { detail: err.message } : {}),
    });
}
