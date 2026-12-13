// Creates the Pinecone index LinguaNest needs: 1536 dimensions (OpenAI text-embedding-3-small),
// cosine metric, serverless on AWS us-east-1. Run once from the server folder:
//   node scripts/create-index.js
import "dotenv/config";
import { Pinecone } from "@pinecone-database/pinecone";

const name = process.env.PINECONE_INDEX || "linguanest";
if (!process.env.PINECONE_API_KEY || process.env.PINECONE_API_KEY.startsWith("pcsk_...")) {
    console.error("PINECONE_API_KEY is missing in server/.env");
    process.exit(1);
}

const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
const { indexes = [] } = await pc.listIndexes();
const existing = indexes.find((i) => i.name === name);

if (existing) {
    console.log(`Index "${name}" already exists: ${existing.dimension} dimensions, ${existing.metric}.`);
    if (existing.dimension !== 1536) {
        console.log("It must have 1536 dimensions. Delete it in the Pinecone website, then run this again.");
        process.exit(1);
    }
} else {
    await pc.createIndex({
        name,
        dimension: 1536,
        metric: "cosine",
        spec: { serverless: { cloud: "aws", region: "us-east-1" } },
        waitUntilReady: true,
    });
    console.log(`Index "${name}" created: 1536 dimensions, cosine, AWS us-east-1. Ready.`);
}
