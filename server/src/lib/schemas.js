import { z } from "zod";

// ---------- AI output: the model must fill these shapes ----------

export const flashcardSetSchema = z.object({
    cards: z
        .array(
            z.object({
                front: z.string().describe("word or phrase in the target language"),
                back: z.string().describe("meaning in the learner's language"),
                example: z.string().describe("short example sentence in the target language"),
                partOfSpeech: z.enum(["noun", "verb", "adjective", "adverb", "phrase", "other"]),
                page: z.number().int().describe("page of the source the card came from"),
            })
        )
        .min(5)
        .max(20),
});

export const quizSchema = z.object({
    questions: z
        .array(
            z.object({
                type: z.enum(["vocabulary_recall", "sentence_completion", "translation"]),
                prompt: z.string().describe("for sentence_completion, use ___ for the gap"),
                options: z.array(z.string()).length(4),
                correctIndex: z.number().int().min(0).max(3),
                explanation: z.string().describe("why the answer is right, in the learner's language"),
            })
        )
        .min(5)
        .max(10),
});

// ---------- Request bodies: checked before a route does anything ----------

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const password = z.string().min(8, "Password must be at least 8 characters").max(100);

export const registerBody = z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
    email: z.string().trim().email("Enter a valid email address"),
    password,
    targetLanguage: z.string().trim().min(2).max(40),
    nativeLanguage: z.string().trim().min(2).max(40),
});

export const loginBody = z.object({
    email: z.string().trim().email("Enter a valid email address"),
    password: z.string().min(1, "Enter your password"),
});

export const profileBody = z.object({
    name: z.string().trim().min(2).max(60).optional(),
    targetLanguage: z.string().trim().min(2).max(40).optional(),
    nativeLanguage: z.string().trim().min(2).max(40).optional(),
});

export const conversationBody = z.object({
    title: z.string().trim().max(80).optional(),
    documentId: objectId.nullable().optional(),
});

export const generateBody = z
    .object({
        documentId: objectId.optional(),
        topic: z.string().trim().min(2).max(120).optional(),
        count: z.coerce.number().int().min(5).max(10).default(10),
        title: z.string().trim().max(80).optional(),
    })
    .refine((b) => b.documentId || b.topic, { message: "Pick a document or type a topic" });

export const cardReviewBody = z.object({ known: z.boolean() });

export const attemptBody = z.object({
    answers: z.array(z.number().int().min(-1).max(3)).min(1),
});

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD");

export const taskBody = z.object({
    title: z.string().trim().min(2).max(120),
    type: z.enum(["new_words", "review", "quiz", "speaking", "reading"]),
    date: dateString,
    minutes: z.coerce.number().int().min(5).max(120),
    documentId: objectId.nullable().optional(),
});

export const taskPatchBody = taskBody.partial().extend({ done: z.boolean().optional() });

export const speakBody = z.object({ text: z.string().trim().min(1).max(2000) });

export const askBody = z.object({
    question: z.string().trim().min(2).max(500),
    documentId: objectId.nullable().optional(),
});
