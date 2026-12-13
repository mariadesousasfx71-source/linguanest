import { useState } from "react";
import { toast } from "sonner";
import { ListChecks, Trash2, Trophy, CheckCircle2, XCircle, Play, History, Braces } from "lucide-react";
import { api } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import { cn, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EmptyState, ErrorBox, ListSkeleton, PageHeader } from "@/components/States";
import GenerateForm from "@/components/GenerateForm";

const TYPE_LABEL = {
    vocabulary_recall: "Vocabulary",
    sentence_completion: "Fill the gap",
    translation: "Translation",
};

export default function Quiz() {
    const quizzes = useApi("/api/quizzes");
    const attempts = useApi("/api/quizzes/attempts");
    const docs = useApi("/api/documents");
    const readyDocs = (docs.data?.documents || []).filter((d) => d.status === "ready");
    const [generating, setGenerating] = useState(false);
    const [active, setActive] = useState(null);

    const generate = async (body) => {
        setGenerating(true);
        try {
            const { quiz } = await api("/api/quizzes/generate", { method: "POST", body });
            toast.success(`${quiz.questions.length}-question quiz ready`);
            quizzes.reload({ quiet: true });
            setActive(quiz);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setGenerating(false);
        }
    };

    const remove = async (quiz) => {
        if (!window.confirm(`Delete "${quiz.title}" and its scores?`)) return;
        try {
            await api(`/api/quizzes/${quiz._id}`, { method: "DELETE" });
            quizzes.reload({ quiet: true });
            attempts.reload({ quiet: true });
        } catch (err) {
            toast.error(err.message);
        }
    };

    if (active) {
        return (
            <TakeQuiz
                quiz={active}
                onClose={() => {
                    setActive(null);
                    attempts.reload({ quiet: true });
                }}
            />
        );
    }

    const list = quizzes.data?.quizzes || [];
    const history = attempts.data?.attempts || [];

    return (
        <div className="mx-auto max-w-5xl">
            <PageHeader title="Quizzes" text="Vocabulary recall, fill-the-gap and translation questions from your material." />

            <Card className="mb-8">
                <CardHeader>
                    <CardTitle>Make a quiz</CardTitle>
                    <CardDescription>Every question can be answered from your document.</CardDescription>
                </CardHeader>
                <CardContent>
                    <GenerateForm docs={readyDocs} counts={[5, 8, 10]} defaultCount={5} busy={generating} onGenerate={generate} label="Generate quiz" />
                </CardContent>
            </Card>

            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <section className="min-w-0">
                    <h2 className="mb-3 font-semibold">Your quizzes</h2>
                    {quizzes.loading ? (
                        <ListSkeleton />
                    ) : quizzes.error ? (
                        <ErrorBox message={quizzes.error} onRetry={quizzes.reload} />
                    ) : list.length === 0 ? (
                        <EmptyState icon={ListChecks} title="No quizzes yet" text="Generate one above to test yourself." />
                    ) : (
                        <ul className="space-y-3">
                            {list.map((q) => (
                                <li key={q._id}>
                                    <Card className="flex-row items-center gap-3 px-4 py-4">
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-medium">{q.title}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {q.questions.length} questions · {formatDate(q.createdAt)}
                                            </p>
                                        </div>
                                        <Button size="sm" onClick={() => setActive(q)}>
                                            <Play /> Start
                                        </Button>
                                        <Button variant="ghost" size="icon" aria-label="Delete quiz" onClick={() => remove(q)}>
                                            <Trash2 className="text-muted-foreground" />
                                        </Button>
                                    </Card>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="min-w-0">
                    <h2 className="mb-3 flex items-center gap-2 font-semibold">
                        <History className="size-4" /> History
                    </h2>
                    {attempts.loading ? (
                        <ListSkeleton rows={2} />
                    ) : attempts.error ? (
                        <ErrorBox message={attempts.error} onRetry={attempts.reload} />
                    ) : history.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Your scores appear here after your first quiz.</p>
                    ) : (
                        <Card className="gap-0 py-1">
                            {history.map((a) => (
                                <div key={a._id} className="flex items-center justify-between gap-2 border-b px-4 py-2.5 last:border-0">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm">{a.quizTitle}</p>
                                        <p className="text-xs text-muted-foreground">{formatDate(a.createdAt)}</p>
                                    </div>
                                    <Badge variant={a.score / a.total >= 0.7 ? "success" : "warning"}>
                                        {a.score}/{a.total}
                                    </Badge>
                                </div>
                            ))}
                        </Card>
                    )}
                </section>
            </div>
        </div>
    );
}

function TakeQuiz({ quiz, onClose }) {
    const [index, setIndex] = useState(0);
    const [answers, setAnswers] = useState([]);
    const [checked, setChecked] = useState(null); // { correct, correctIndex, explanation }
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState(null);
    const question = quiz.questions[index];
    const chosen = answers[index];

    // Lock the answer: the server says right or wrong (the browser never had the answers)
    const choose = async (option) => {
        if (checked || busy) return;
        setBusy(true);
        try {
            const res = await api(`/api/quizzes/${quiz._id}/check`, { method: "POST", body: { index, answer: option } });
            setAnswers((a) => Object.assign([...a], { [index]: option }));
            setChecked(res);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setBusy(false);
        }
    };

    const next = async () => {
        if (index < quiz.questions.length - 1) {
            setIndex(index + 1);
            setChecked(null);
            return;
        }
        // Last question: the server scores the whole attempt and saves it
        setBusy(true);
        try {
            const data = await api(`/api/quizzes/${quiz._id}/attempts`, { method: "POST", body: { answers } });
            setResult(data);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setBusy(false);
        }
    };

    if (result) {
        const { score, total } = result.attempt;
        return (
            <div className="mx-auto max-w-xl pt-6 text-center">
                <Trophy className="mx-auto size-12 text-accent-foreground" />
                <h1 className="mt-3 text-2xl font-bold">
                    {score} / {total}
                </h1>
                <p className="mt-1 text-muted-foreground">{score / total >= 0.8 ? "Excellent work!" : score / total >= 0.5 ? "Good, keep practising." : "Review these words and try again."}</p>
                <Card className="mt-6 gap-0 py-1 text-left">
                    {quiz.questions.map((q, i) => (
                        <div key={i} className="flex items-start gap-3 border-b px-4 py-3 last:border-0">
                            {result.results[i].correct ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />}
                            <div className="text-sm">
                                <p>{q.prompt}</p>
                                <p className="text-muted-foreground">Answer: {q.options[result.results[i].correctIndex]}</p>
                            </div>
                        </div>
                    ))}
                </Card>
                <div className="mt-6 flex justify-center gap-3">
                    <Button variant="outline" onClick={() => showRaw(quiz._id)}>
                        <Braces /> Raw JSON
                    </Button>
                    <Button onClick={onClose}>Back to quizzes</Button>
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-2xl">
            <div className="mb-4 flex items-center justify-between">
                <Button variant="ghost" size="sm" onClick={onClose}>
                    ← Quit
                </Button>
                <span className="text-sm text-muted-foreground">
                    Question {index + 1} of {quiz.questions.length}
                </span>
            </div>
            <Progress value={(index / quiz.questions.length) * 100} className="mb-6" />

            <Card>
                <CardHeader>
                    <Badge variant="secondary" className="w-fit">
                        {TYPE_LABEL[question.type]}
                    </Badge>
                    <CardTitle className="mt-2 text-xl leading-snug">{question.prompt}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                    {question.options.map((option, i) => {
                        const isCorrect = checked && i === checked.correctIndex;
                        const isWrongPick = checked && i === chosen && !checked.correct;
                        return (
                            <button
                                key={i}
                                type="button"
                                disabled={Boolean(checked) || busy}
                                onClick={() => choose(i)}
                                className={cn(
                                    "flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors",
                                    !checked && "hover:border-primary hover:bg-secondary",
                                    isCorrect && "border-success bg-success/10",
                                    isWrongPick && "border-destructive bg-destructive/10"
                                )}
                            >
                                <span className="flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold">{String.fromCharCode(65 + i)}</span>
                                <span className="flex-1">{option}</span>
                                {isCorrect && <CheckCircle2 className="size-4 text-success" />}
                                {isWrongPick && <XCircle className="size-4 text-destructive" />}
                            </button>
                        );
                    })}

                    {checked && (
                        <div className={cn("mt-4 rounded-lg p-4 text-sm", checked.correct ? "bg-success/10" : "bg-destructive/5")}>
                            <p className="font-semibold">{checked.correct ? "Correct!" : "Not quite."}</p>
                            <p className="mt-1 text-muted-foreground">{checked.explanation}</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            <div className="mt-4 flex justify-end">
                <Button disabled={!checked || busy} onClick={next}>
                    {index < quiz.questions.length - 1 ? "Next question" : "See my score"}
                </Button>
            </div>
        </div>
    );
}

// Opens the raw structured output (for Q&A) in a new tab, with the login token
async function showRaw(quizId) {
    try {
        const data = await api(`/api/debug/raw/${quizId}`);
        const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
        window.open(url, "_blank");
    } catch (err) {
        toast.error(err.message);
    }
}
