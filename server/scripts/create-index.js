// Creates the Pinecone index LinguaNest needs: 768 dimensions (Google gemini-embedding-001,
// see EMBEDDING_DIMENSIONS in src/lib/ai.js), cosine metric, serverless on AWS us-east-1.
// Run from the server folder:
//   node scripts/create-index.js              create the index if it does not exist
//   node scripts/create-index.js --recreate   delete an old index with the wrong size, then create it
// --recreate deletes every vector in that index, so uploaded PDFs must be uploaded again.
import "dotenv/config";
import { Pinecone } from "@pinecone-database/pinecone";

const DIMENSION = 768;
const name = process.env.PINECONE_INDEX || "linguanest";
const recreate = process.argv.includes("--recreate");

if (!process.env.PINECONE_API_KEY || process.env.PINECONE_API_KEY.startsWith("pcsk_...")) {
    console.error("PINECONE_API_KEY is missing in server/.env");
    process.exit(1);
}

const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
const { indexes = [] } = await pc.listIndexes();
const existing = indexes.find((i) => i.name === name);

if (existing && existing.dimension === DIMENSION) {
    console.log(`Index "${name}" already exists with ${DIMENSION} dimensions. Nothing to do.`);
    process.exit(0);
}

if (existing) {
    if (!recreate) {
        console.log(`Index "${name}" has ${existing.dimension} dimensions, but LinguaNest now needs ${DIMENSION}.`);
        console.log("Run this again with --recreate to delete it and make a new one:");
        console.log("  node scripts/create-index.js --recreate");
        process.exit(1);
    }
    console.log(`Deleting old index "${name}" (${existing.dimension} dimensions)...`);
    await pc.deleteIndex(name);
    // Pinecone needs a few seconds before the same name can be used again
    for (let i = 0; i < 30; i++) {
        const { indexes: now = [] } = await pc.listIndexes();
        if (!now.some((x) => x.name === name)) break;
        await new Promise((r) => setTimeout(r, 2000));
    }
}

await pc.createIndex({
    name,
    dimension: DIMENSION,
    metric: "cosine",
    spec: { serverless: { cloud: "aws", region: "us-east-1" } },
    waitUntilReady: true,
});
console.log(`Index "${name}" created: ${DIMENSION} dimensions, cosine, AWS us-east-1. Ready.`);
