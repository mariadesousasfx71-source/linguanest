import rateLimit from "express-rate-limit";

// AI routes cost money, so each user gets 15 AI requests a minute.
// Use AFTER requireAuth so req.userId is set: router.post("/", requireAuth, aiLimiter, handler)
export const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 15,
    keyGenerator: (req) => req.userId,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Too many requests. Please wait a minute and try again." },
});

// Login and register: 10 tries per 15 minutes per IP, against password guessing
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Too many login attempts. Please wait 15 minutes and try again." },
});
