import mongoose from "mongoose";
import { env } from "./env.js";

// Connect once at start-up. If MongoDB cannot be reached, stop with a clear message.
export async function connectDB() {
    try {
        await mongoose.connect(env.MONGODB_URI);
        console.log("MongoDB connected");
    } catch (error) {
        console.error("Could not connect to MongoDB. Check MONGODB_URI and Atlas Network Access.");
        console.error(error.message);
        process.exit(1);
    }
}
