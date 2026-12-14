import { useState } from "react";
import { CheckCircle2, XCircle, Loader2, ChevronDown, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

const NAMES = {
    get_schedule: "Read schedule",
    create_study_task: "Create task",
    create_study_plan: "Create plan",
    update_task: "Update task",
    get_due_flashcards: "Count due flashcards",
};

// One line that says what the tool did, from its result
function summary(toolName, result) {
    if (!result) return "";
    if (!result.ok) return result.error;
    const d = result.data;
    const day = (s) => new Date(`${s}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" });
    switch (toolName) {
        case "create_study_task":
            return `Created: ${d.title}, ${day(d.date)} (${d.minutes} min)`;
        case "create_study_plan": {
            const dates = d.created.map((t) => t.date).sort();
            const skipped = d.skipped?.length ? `, ${d.skipped.length} skipped (past date)` : "";
            const span = dates[0] === dates.at(-1) ? day(dates[0]) : `${day(dates[0])} to ${day(dates.at(-1))}`;
            return `Created ${d.created.length} task${d.created.length === 1 ? "" : "s"}: ${span}${skipped}`;
        }
        case "update_task":
            return `Updated: ${d.title}${d.done ? " ✓ done" : ""}, ${day(d.date)}`;
        case "get_schedule":
            return `${d.length} task${d.length === 1 ? "" : "s"} found`;
        case "get_due_flashcards":
            return `${d.totalDue} card${d.totalDue === 1 ? "" : "s"} due on ${day(d.date)}`;
        default:
            return "Done";
    }
}

// Tool-call transparency: tool name, arguments as JSON, and its result (red when it failed)
export default function ToolCallCard({ invocation }) {
    const [open, setOpen] = useState(false);
    const { toolName, args, state, result } = invocation;
    const done = state === "result";
    const failed = done && result && !result.ok;

    return (
        <div className={cn("my-1.5 rounded-lg border bg-background text-xs", failed && "border-destructive/40 bg-destructive/5")}>
            <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 px-3 py-2 text-left">
                {!done ? (
                    <Loader2 className="size-3.5 animate-spin text-primary" />
                ) : failed ? (
                    <XCircle className="size-3.5 text-destructive" />
                ) : (
                    <CheckCircle2 className="size-3.5 text-success" />
                )}
                <Wrench className="size-3 text-muted-foreground" />
                <code className="font-semibold">{toolName}</code>
                <span className={cn("min-w-0 flex-1 truncate", failed ? "text-destructive" : "text-muted-foreground")}>
                    {done ? summary(toolName, result) : `${NAMES[toolName] || "Planning"}…`}
                </span>
                <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform", open && "rotate-180")} />
            </button>
            {open && (
                <div className="space-y-2 border-t px-3 py-2">
                    <div>
                        <p className="mb-1 font-semibold text-muted-foreground">Arguments</p>
                        <pre className="overflow-x-auto rounded bg-muted p-2">{JSON.stringify(args, null, 2)}</pre>
                    </div>
                    {done && (
                        <div>
                            <p className="mb-1 font-semibold text-muted-foreground">Result</p>
                            <pre className="max-h-48 overflow-auto rounded bg-muted p-2">{JSON.stringify(result, null, 2)}</pre>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
