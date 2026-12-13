import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/auth.js";
import documentRoutes from "./routes/documents.js";
import conversationRoutes from "./routes/conversations.js";
import chatRoutes from "./routes/chat.js";
import flashcardRoutes from "./routes/flashcards.js";
import quizRoutes from "./routes/quizzes.js";
import voiceRoutes from "./routes/voice.js";
import agentRoutes from "./routes/agent.js";
import taskRoutes from "./routes/tasks.js";
import debugRoutes from "./routes/debug.js";

const app = express();

app.set("trust proxy", 1); // Railway sits behind a proxy: needed for correct IPs in the login rate limit
app.use(helmet());
app.use(
    cors({
        origin: env.CLIENT_URLS,
        // the Vercel AI SDK reads this header from streamed chat answers
        exposedHeaders: ["x-vercel-ai-data-stream"],
    })
);
app.use(express.json({ limit: "1mb" }));

// Health check: open http://localhost:5000/api/health to see the API is running
app.get("/api/health", (req, res) => {
    res.json({ ok: true, app: "LinguaNest API", time: new Date().toISOString() });
});

app.use("/api/auth", authRoutes); // Step 3
app.use("/api/documents", documentRoutes); // Step 4
app.use("/api/conversations", conversationRoutes); // Step 5
app.use("/api/chat", chatRoutes); // Step 5
app.use("/api/flashcards", flashcardRoutes); // Step 6
app.use("/api/quizzes", quizRoutes); // Step 6
app.use("/api/debug", debugRoutes); // Step 6 (raw JSON for Q&A)
app.use("/api/voice", voiceRoutes); // Step 7
app.use("/api/tasks", taskRoutes); // Step 8
app.use("/api/agent", agentRoutes); // Step 8

// Unknown API address, then the one error handler (Step 9)
app.use("/api", notFound);
app.use(errorHandler);

await connectDB();
app.listen(env.PORT, () => console.log(`LinguaNest API running on http://localhost:${env.PORT}`));
