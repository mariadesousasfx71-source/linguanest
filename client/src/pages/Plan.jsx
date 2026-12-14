import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { toast } from "sonner";
import { CalendarDays, Plus, Trash2, Pencil, Send, Bot, RotateCw, Check, X, Loader2 } from "lucide-react";
import { api, API_URL, getToken } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { cn, localDate, addDays, readStreamError } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/select";
import { EmptyState, ErrorBox, ListSkeleton, PageHeader } from "@/components/States";
import ToolCallCard from "@/components/ToolCallCard";
import Markdown from "@/components/Markdown";
import TypingDots from "@/components/TypingDots";

const TYPES = {
    new_words: { label: "New words", variant: "default" },
    review: { label: "Review", variant: "secondary" },
    quiz: { label: "Quiz", variant: "warning" },
    speaking: { label: "Speaking", variant: "success" },
    reading: { label: "Reading", variant: "outline" },
};

// If the model ends on a tool call without writing a summary, build one from the tool results,
// so the learner always gets a closing line (e.g. "I added 5 tasks for Mon 14 Dec to Fri 18 Dec").
function fallbackSummary(parts) {
    const results = parts.filter((p) => p.type === "tool-invocation" && p.toolInvocation.state === "result");
    if (!results.length || parts.some((p) => p.type === "text" && p.text.trim())) return null;
    // Tasks saved by either tool: one at a time (create_study_task) or a whole plan (create_study_plan)
    const created = results
        .filter((p) => p.toolInvocation.result?.ok)
        .flatMap((p) =>
            p.toolInvocation.toolName === "create_study_task"
                ? [p.toolInvocation.result.data]
                : p.toolInvocation.toolName === "create_study_plan"
                  ? p.toolInvocation.result.data.created
                  : []
        );
    const updated = results.filter((p) => p.toolInvocation.toolName === "update_task" && p.toolInvocation.result?.ok);
    const failed = results.filter((p) => p.toolInvocation.result?.ok === false);
    const days = [...new Set(created.map((t) => t?.date).filter(Boolean))].sort();
    const done = [];
    if (created.length) done.push(`added ${created.length} task${created.length > 1 ? "s" : ""}${days.length > 1 ? ` from ${days[0]} to ${days.at(-1)}` : days.length ? ` for ${days[0]}` : ""}`);
    if (updated.length) done.push(`updated ${updated.length}`);
    const lines = [];
    if (done.length) lines.push(`Done: I ${done.join(" and ")}. You can see and tick them off on the left.`);
    if (failed.length) lines.push(`${failed.length} step${failed.length > 1 ? "s" : ""} failed (see the red card). Please try again or choose another date.`);
    return lines.length ? lines.join(" ") : null;
}

const dayLabel = (yyyyMmDd, today) => {
    if (yyyyMmDd === today) return "Today";
    if (yyyyMmDd === addDays(today, 1)) return "Tomorrow";
    return new Date(`${yyyyMmDd}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });
};

export default function Plan() {
    const today = localDate();
    const from = addDays(today, -7);
    const tasks = useApi(`/api/tasks?from=${from}`);

    return (
        <div className="mx-auto max-w-6xl">
            <PageHeader title="Study plan" text="Ask the planner to build a schedule, or add and tick off tasks yourself. Both stay in sync." />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_26rem]">
                <Dashboard tasks={tasks} today={today} />
                <AgentChat today={today} onToolsDone={() => tasks.reload({ quiet: true })} />
            </div>
        </div>
    );
}

function Dashboard({ tasks, today }) {
    const [adding, setAdding] = useState(false);
    const list = tasks.data?.tasks || [];

    const byDay = useMemo(() => {
        const groups = new Map();
        for (const t of list) {
            const day = t.date.slice(0, 10);
            if (!groups.has(day)) groups.set(day, []);
            groups.get(day).push(t);
        }
        return [...groups.entries()];
    }, [list]);

    const doneCount = list.filter((t) => t.done).length;

    const patch = async (task, changes) => {
        tasks.setData((d) => ({ tasks: d.tasks.map((t) => (t._id === task._id ? { ...t, ...changes } : t)) })); // instant tick
        try {
            await api(`/api/tasks/${task._id}`, { method: "PATCH", body: changes });
            tasks.reload({ quiet: true });
        } catch (err) {
            toast.error(err.message);
            tasks.reload({ quiet: true });
        }
    };

    const remove = async (task) => {
        try {
            await api(`/api/tasks/${task._id}`, { method: "DELETE" });
            tasks.reload({ quiet: true });
        } catch (err) {
            toast.error(err.message);
        }
    };

    return (
        <section className="min-w-0">
            <div className="mb-3 flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                    {list.length ? `${doneCount} of ${list.length} tasks done` : "No tasks yet"}
                </p>
                <Button size="sm" variant="outline" onClick={() => setAdding((a) => !a)}>
                    <Plus /> Add task
                </Button>
            </div>

            {adding && (
                <TaskForm
                    today={today}
                    onCancel={() => setAdding(false)}
                    onSave={async (body) => {
                        await api("/api/tasks", { method: "POST", body });
                        setAdding(false);
                        tasks.reload({ quiet: true });
                        toast.success("Task added");
                    }}
                />
            )}

            {tasks.loading ? (
                <ListSkeleton rows={4} />
            ) : tasks.error ? (
                <ErrorBox message={tasks.error} onRetry={tasks.reload} />
            ) : byDay.length === 0 ? (
                <EmptyState icon={CalendarDays} title="Your plan is empty" text='Try asking the planner: "I have a French test in 7 days, 30 minutes a day, plan it".' />
            ) : (
                <div className="space-y-5">
                    {byDay.map(([day, dayTasks]) => (
                        <div key={day}>
                            <h3 className={cn("mb-2 text-sm font-semibold", day === today ? "text-primary" : day < today ? "text-muted-foreground" : "")}>
                                {dayLabel(day, today)}
                                <span className="ml-2 font-normal text-muted-foreground">{dayTasks.reduce((n, t) => n + t.minutes, 0)} min</span>
                            </h3>
                            <ul className="space-y-2">
                                {dayTasks.map((task) => (
                                    <TaskRow key={task._id} task={task} today={today} onPatch={patch} onRemove={remove} />
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

function TaskRow({ task, today, onPatch, onRemove }) {
    const [editing, setEditing] = useState(false);
    if (editing) {
        return (
            <li>
                <TaskForm
                    today={today}
                    initial={{ ...task, date: task.date.slice(0, 10) }}
                    onCancel={() => setEditing(false)}
                    onSave={async (body) => {
                        await onPatch(task, body);
                        setEditing(false);
                    }}
                />
            </li>
        );
    }
    return (
        <li>
            <Card className="flex-row items-center gap-3 px-3 py-2.5">
                <input
                    type="checkbox"
                    checked={task.done}
                    onChange={(e) => onPatch(task, { done: e.target.checked })}
                    className="size-4 cursor-pointer accent-[var(--primary)]"
                    aria-label={`Mark "${task.title}" done`}
                />
                <div className="min-w-0 flex-1">
                    <p className={cn("text-sm", task.done && "text-muted-foreground line-through")}>{task.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge variant={TYPES[task.type].variant}>{TYPES[task.type].label}</Badge>
                        <span className="text-xs text-muted-foreground">{task.minutes} min</span>
                        {task.source === "agent" && (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                <Bot className="size-3" /> planner
                            </span>
                        )}
                    </div>
                </div>
                <Button variant="ghost" size="icon" aria-label="Edit task" onClick={() => setEditing(true)}>
                    <Pencil className="size-4 text-muted-foreground" />
                </Button>
                <Button variant="ghost" size="icon" aria-label="Delete task" onClick={() => onRemove(task)}>
                    <Trash2 className="size-4 text-muted-foreground" />
                </Button>
            </Card>
        </li>
    );
}

function TaskForm({ today, initial, onSave, onCancel }) {
    const [form, setForm] = useState({
        title: initial?.title || "",
        type: initial?.type || "new_words",
        date: initial?.date || today,
        minutes: initial?.minutes || 20,
    });
    const [busy, setBusy] = useState(false);
    const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
            await onSave({ ...form, minutes: Number(form.minutes) });
        } catch (err) {
            toast.error(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Card className="mb-3 p-3">
            <form onSubmit={submit} className="grid gap-2 sm:grid-cols-[1fr_8rem_9rem_5rem_auto]">
                <Input required minLength={2} placeholder="e.g. Learn 15 food words" value={form.title} onChange={set("title")} aria-label="Task title" />
                <NativeSelect value={form.type} onChange={set("type")} aria-label="Type">
                    {Object.entries(TYPES).map(([value, { label }]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </NativeSelect>
                <Input type="date" required value={form.date} onChange={set("date")} aria-label="Date" />
                <Input type="number" min={5} max={120} required value={form.minutes} onChange={set("minutes")} aria-label="Minutes" />
                <div className="flex gap-1">
                    <Button type="submit" size="icon" disabled={busy} aria-label="Save">
                        {busy ? <Loader2 className="animate-spin" /> : <Check />}
                    </Button>
                    <Button type="button" size="icon" variant="ghost" onClick={onCancel} aria-label="Cancel">
                        <X />
                    </Button>
                </div>
            </form>
        </Card>
    );
}

function AgentChat({ today, onToolsDone }) {
    const { user } = useAuth();
    const bottom = useRef(null);
    const { messages, input, setInput, handleInputChange, handleSubmit, status, error, reload } = useChat({
        api: `${API_URL}/api/agent`,
        id: "study-agent",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: { today },
        onFinish: onToolsDone, // tasks the agent created appear on the left without a reload
    });
    const busy = status === "submitted" || status === "streaming";

    useEffect(() => {
        bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }, [messages, status]);

    // Also refresh the dashboard as soon as each create/update tool finishes
    const finishedTools = messages.flatMap((m) => m.parts || []).filter((p) => p.type === "tool-invocation" && p.toolInvocation.state === "result").length;
    useEffect(() => {
        if (finishedTools) onToolsDone();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [finishedTools]);

    const examples = [
        `I have a ${user.targetLanguage} test in 7 days, 30 minutes a day, plan it`,
        "What's left this week?",
        "Add a task for last Monday",
    ];

    return (
        <Card className="flex h-[36rem] flex-col gap-0 overflow-hidden py-0 lg:sticky lg:top-6 lg:h-[calc(100vh-10rem)]">
            <CardHeader className="border-b py-4">
                <CardTitle className="flex items-center gap-2">
                    <Bot className="size-4 text-primary" /> Study planner
                </CardTitle>
                <CardDescription>It reads and writes your plan with tools. Click a tool card to see its data.</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 space-y-3 overflow-y-auto py-4">
                {messages.length === 0 && (
                    <div className="space-y-2">
                        {examples.map((ex) => (
                            <button key={ex} onClick={() => setInput(ex)} className="block w-full rounded-lg border px-3 py-2 text-left text-sm hover:bg-secondary">
                                {ex}
                            </button>
                        ))}
                    </div>
                )}
                {messages.map((m) => (
                    <div key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                        <div className={cn("max-w-[92%] rounded-2xl px-3.5 py-2", m.role === "user" ? "bg-primary text-primary-foreground" : "w-full border bg-muted/40")}>
                            {m.role === "user" ? (
                                <p className="text-sm">{m.content}</p>
                            ) : (
                                <>
                                    {(m.parts || []).map((part, i) => {
                                        if (part.type === "text" && part.text.trim()) return <Markdown key={i}>{part.text}</Markdown>;
                                        if (part.type === "tool-invocation") return <ToolCallCard key={i} invocation={part.toolInvocation} />;
                                        return null;
                                    })}
                                    {!(busy && m.id === messages.at(-1)?.id) && fallbackSummary(m.parts || []) && (
                                        <p className="mt-2 text-sm">{fallbackSummary(m.parts || [])}</p>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                ))}
                {status === "submitted" && <TypingDots label="Planning" />}
                {error && (
                    <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                        <span className="flex-1">{readStreamError(error, "The planner could not finish.")}</span>
                        <Button variant="outline" size="sm" onClick={() => reload()}>
                            <RotateCw /> Retry
                        </Button>
                    </div>
                )}
                <div ref={bottom} />
            </CardContent>
            <form onSubmit={handleSubmit} className="flex items-end gap-2 border-t p-3">
                <Textarea
                    rows={1}
                    value={input}
                    onChange={handleInputChange}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            if (input.trim() && !busy) handleSubmit();
                        }
                    }}
                    placeholder="Plan my week…"
                    className="max-h-32 min-h-10 resize-none"
                    aria-label="Message the planner"
                />
                <Button type="submit" size="icon" disabled={busy || !input.trim()} aria-label="Send">
                    <Send />
                </Button>
            </form>
        </Card>
    );
}
