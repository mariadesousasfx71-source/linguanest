// Express 4 does not catch errors thrown in async routes, so every async route is wrapped:
// router.get("/", requireAuth, asyncHandler(async (req, res) => { ... }))
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Throw httpError(404, "Not found") inside a route to answer with that status and message
export function httpError(status, message) {
    const err = new Error(message);
    err.status = status;
    err.expose = true;
    return err;
}

// True when an AI provider refused the call because a free-tier limit was reached (HTTP 429).
// The AI SDK wraps the error after its retries, so the status can sit on lastError.
export const isRateLimited = (err) => err?.statusCode === 429 || err?.lastError?.statusCode === 429;
export const RATE_LIMIT_MESSAGE = "The free AI limit for this minute was reached. Please wait a minute and try again.";
