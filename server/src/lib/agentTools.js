import { tool } from "ai";
import { z } from "zod";
import StudyTask from "../models/StudyTask.js";
import FlashcardSet from "../models/FlashcardSet.js";
import { toDay, dayString } from "./dates.js";

// Every tool returns { ok: true, data } or { ok: false, error }, so a failure becomes a message
// the model can explain or retry, instead of crashing the whole chat.
const safe = async (fn) => {
    try {
        return { ok: true, data: await fn() };
    } catch (e) {
        return { ok: false, error: e.message };
    }
};

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("YYYY-MM-DD");

// A short, readable version of a task for the model (and the tool cards in the UI)
const brief = (t) => ({
    _id: String(t._id),
    title: t.title,
    type: t.type,
    date: dayString(t.date),
    minutes: t.minutes,
    done: t.done,
});

// Cards due for review on or before a date, across all of this user's sets
export async function countDueCards(userId, date) {
    const end = new Date(date.getTime() + 24 * 60 * 60 * 1000 - 1); // end of that day
    const sets = await FlashcardSet.find({ userId }, { title: 1, "cards.dueAt": 1 }).lean();
    const perSet = sets.map((s) => ({ set: s.title, due: s.cards.filter((c) => new Date(c.dueAt) <= end).length }));
    return { date: dayString(date), totalDue: perSet.reduce((n, s) => n + s.due, 0), perSet };
}

// The fields of one study task, shared by create_study_task and create_study_plan
const taskFields = z.object({
    title: z.string().min(2).max(120),
    date: dateString.describe("YYYY-MM-DD, today or later"),
    type: z.enum(["new_words", "review", "quiz", "speaking", "reading"]),
    minutes: z.number().int().min(5).max(120),
});

// The tools are built for ONE user: userId comes from the login token, never from the model,
// so a tool can never read or change another user's tasks.
// today = the learner's own date (sent by the browser), used to refuse past dates.
export const makeTools = (userId, today) => ({
    get_schedule: tool({
        description: "List the learner's study tasks between two dates (inclusive). Call this before planning to avoid clashes.",
        parameters: z.object({ from: dateString, to: dateString }),
        execute: async ({ from, to }) =>
            safe(async () => {
                const tasks = await StudyTask.find({ userId, date: { $gte: toDay(from), $lte: toDay(to) } })
                    .sort({ date: 1, createdAt: 1 })
                    .lean();
                return tasks.map(brief);
            }),
    }),

    // A whole plan in ONE call: the model cannot stop halfway through a plan and then
    // describe days it never saved, and one call uses far fewer tokens than one call per day.
    create_study_plan: tool({
        description: "Create a whole multi-day plan in ONE call, with one entry per task. Use this to build a plan.",
        parameters: z.object({ tasks: z.array(taskFields).min(1).max(21) }),
        execute: async ({ tasks }) =>
            safe(async () => {
                const allowed = tasks.filter((t) => t.date >= today);
                if (!allowed.length) throw new Error("Date is in the past");
                const docs = await StudyTask.insertMany(
                    allowed.map((t) => ({ ...t, date: toDay(t.date), userId, source: "agent" }))
                );
                const skipped = tasks.filter((t) => t.date < today).map((t) => ({ date: t.date, error: "Date is in the past" }));
                return { created: docs.map(brief), skipped };
            }),
    }),

    create_study_task: tool({
        description: "Create ONE dated study task, e.g. when the learner asks to add a single task.",
        parameters: taskFields,
        execute: async (args) =>
            safe(async () => {
                if (args.date < today) throw new Error("Date is in the past");
                const task = await StudyTask.create({ ...args, date: toDay(args.date), userId, source: "agent" });
                return brief(task);
            }),
    }),

    update_task: tool({
        description: "Change a task's title, type, date, minutes or done status. Use the _id from get_schedule.",
        parameters: z.object({
            taskId: z.string(),
            title: z.string().min(2).max(120).optional(),
            type: z.enum(["new_words", "review", "quiz", "speaking", "reading"]).optional(),
            date: dateString.optional(),
            minutes: z.number().int().min(5).max(120).optional(),
            done: z.boolean().optional(),
        }),
        execute: async ({ taskId, ...changes }) =>
            safe(async () => {
                if (!/^[a-f\d]{24}$/i.test(taskId)) throw new Error("Task not found");
                if (changes.date) {
                    if (changes.date < today) throw new Error("Date is in the past");
                    changes.date = toDay(changes.date);
                }
                const task = await StudyTask.findOneAndUpdate({ _id: taskId, userId }, changes, { new: true });
                if (!task) throw new Error("Task not found");
                return brief(task);
            }),
    }),

    get_due_flashcards: tool({
        description: "Count flashcards due for review on a date, to size review tasks.",
        parameters: z.object({ date: dateString }),
        execute: async ({ date }) => safe(() => countDueCards(userId, toDay(date))),
    }),
});
