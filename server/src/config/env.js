import "dotenv/config";
import { z } from "zod";

// Check every setting once, at start-up. A missing key stops the server with a clear
// message instead of failing later in the middle of a request.
const schema = z.object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    PORT: z.coerce.number().default(5000),
    MONGODB_URI: z.string().min(1, "MONGODB_URI is missing"),
    JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
    JWT_EXPIRES_IN: z.string().default("7d"),
    OPENAI_API_KEY: z.string().min(1, "OPENAI_API_KEY is missing"),
    PINECONE_API_KEY: z.string().min(1, "PINECONE_API_KEY is missing"),
    PINECONE_INDEX: z.string().default("linguanest"),
    CLIENT_URL: z.string().default("http://localhost:5173"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
    console.error("Server settings are not complete. Check server/.env:");
    for (const issue of parsed.error.issues) console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
    process.exit(1);
}

export const env = {
    ...parsed.data,
    CLIENT_URLS: parsed.data.CLIENT_URL.split(",").map((url) => url.trim()).filter(Boolean),
};
