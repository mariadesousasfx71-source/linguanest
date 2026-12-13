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
