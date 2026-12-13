import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { env } from "../config/env.js";
import { requireAuth } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimit.js";
import { asyncHandler, httpError } from "../lib/http.js";
import { registerBody, loginBody, profileBody } from "../lib/schemas.js";
import { LANGUAGE_NAMES } from "../lib/languages.js";

const router = Router();

const signToken = (user) => jwt.sign({ sub: user.id }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });

// The language list for the Register page and the Library's language select
router.get("/languages", (req, res) => res.json({ languages: LANGUAGE_NAMES }));

// POST /api/auth/register
router.post(
    "/register",
    authLimiter,
    asyncHandler(async (req, res) => {
        const body = registerBody.parse(req.body);
        if (await User.exists({ email: body.email.toLowerCase() })) {
            throw httpError(409, "An account with this email already exists");
        }
        const user = await User.create({
            name: body.name,
            email: body.email,
            passwordHash: await bcrypt.hash(body.password, 12),
            targetLanguage: body.targetLanguage,
            nativeLanguage: body.nativeLanguage,
        });
        res.status(201).json({ token: signToken(user), user: user.toPublic() });
    })
);

// POST /api/auth/login
router.post(
    "/login",
    authLimiter,
    asyncHandler(async (req, res) => {
        const { email, password } = loginBody.parse(req.body);
        const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
        // Same message for a wrong email and a wrong password, so nobody can test which emails exist
        const ok = user && (await bcrypt.compare(password, user.passwordHash));
        if (!ok) throw httpError(401, "Email or password is incorrect");
        res.json({ token: signToken(user), user: user.toPublic() });
    })
);

// GET /api/auth/me: checks the saved token when the app starts
router.get(
    "/me",
    requireAuth,
    asyncHandler(async (req, res) => {
        const user = await User.findById(req.userId);
        if (!user) throw httpError(401, "Please log in");
        res.json({ user: user.toPublic() });
    })
);

// PATCH /api/auth/me: change name or languages
router.patch(
    "/me",
    requireAuth,
    asyncHandler(async (req, res) => {
        const changes = profileBody.parse(req.body);
        const user = await User.findByIdAndUpdate(req.userId, changes, { new: true });
        if (!user) throw httpError(401, "Please log in");
        res.json({ user: user.toPublic() });
    })
);

export default router;
