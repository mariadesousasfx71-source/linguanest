import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

// Every protected route uses this. It reads "Authorization: Bearer <token>",
// checks it, and puts the user's id on req.userId. Routes scope every query by it.
export function requireAuth(req, res, next) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: "Please log in" });
    try {
        const { sub } = jwt.verify(token, env.JWT_SECRET);
        req.userId = sub;
        next();
    } catch {
        res.status(401).json({ error: "Session expired, please log in again" });
    }
}
