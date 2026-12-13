import { Pinecone } from "@pinecone-database/pinecone";
import { env } from "../config/env.js";

const pinecone = new Pinecone({ apiKey: env.PINECONE_API_KEY });
const index = pinecone.index(env.PINECONE_INDEX);

// One namespace per user = isolation: a query for User A can never return User B's chunks
export const userNamespace = (userId) => index.namespace(String(userId));
