import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Layers, Trash2, PartyPopper, Check, X, BookOpen, Play } from "lucide-react";
import { api } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import { cn, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EmptyState, ErrorBox, ListSkeleton, PageHeader } from "@/components/States";
import GenerateForm from "@/components/GenerateForm";

export default function Flashcards() {
    const sets = useApi("/api/flashcards");
    const docs = useApi("/api/documents");
    const readyDocs = (docs.data?.documents || []).filter((d) => d.status === "ready");
    const [generating, setGenerating] = useState(false);
    const [session, setSession] = useState(null); // { title, cards } while reviewing

    const allSets = sets.data?.sets || [];
    const dueTotal = allSets.reduce((n, s) => n + s.dueCount, 0);

    const generate = async (body) => {
        setGenerating(true);
        try {
            const { set } = await api("/api/flashcards/generate", { method: "POST", body });
            toast.success(`${set.cards.length} cards created`);
            sets.reload({ quiet: true });
        } catch (err) {
            toast.error(err.message);
        } finally {
            setGenerating(false);
        }
    };

    const reviewDue = async () => {
        try {
            const { cards } = await api("/api/flashcards/review");
            setSession({ title: "Cards due today", cards });
        } catch (err) {
            toast.error(err.message);
        }
    };

    const studySet = (set) => setSession({ title: set.title, cards: set.cards.map((c) => ({ ...c, setId: set._id })) });

    const removeSet = async (set) => {
        if (!window.confirm(`Delete "${set.title}"?`)) return;
        try {
            await api(`/api/flashcards/${set._id}`, { method: "DELETE" });
            sets.reload({ quiet: true });
        } catch (err) {
            toast.error(err.message);
        }
    };

    if (session) {
        return (
            <Review
                session={session}
                onClose={() => {
                    setSession(null);
                    sets.reload({ quiet: true });
                }}
            />
        );
    }

    return (
        <div className="mx-auto max-w-5xl">
            <PageHeader title="Flashcards" text="Word → meaning cards made from your material, reviewed with spaced repetition.">
                <Button onClick={reviewDue} disabled={!dueTotal}>
                    <Play /> Review {dueTotal} due
                </Button>
            </PageHeader>

            <Card className="mb-8">
                <CardHeader>
                    <CardTitle>Make a new set</CardTitle>
                    <CardDescription>The AI picks words and phrases that appear in your material.</CardDescription>
                </CardHeader>
                <CardContent>
                    <GenerateForm docs={readyDocs} counts={[5, 10, 15, 20]} defaultCount={10} busy={generating} onGenerate={generate} label="Generate flashcards" />
                </CardContent>
            </Card>

            {sets.loading ? (
                <ListSkeleton />
            ) : sets.error ? (
                <ErrorBox message={sets.error} onRetry={sets.reload} />
            ) : allSets.length === 0 ? (
                <EmptyState
                    icon={Layers}
                    title="No flashcards yet"
                    text={readyDocs.length ? "Generate your first set above." : "Upload a vocabulary list first, then generate cards from it."}
                    action={
                        !readyDocs.length && (
                            <Button asChild variant="outline">
                                <Link to="/library">
                                    <BookOpen /> Go to Library
                                </Link>
                            </Button>
                        )
                    }
                />
            ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                    {allSets.map((set) => {
                        const known = set.cards.filter((c) => c.box >= 3).length;
                        return (
                            <Card key={set._id} className="gap-3">
                                <CardHeader>
                                    <div className="flex items-start justify-between gap-2">
                                        <CardTitle className="leading-snug">{set.title}</CardTitle>
                                        <Button variant="ghost" size="icon" className="-mt-2 -mr-2" aria-label="Delete set" onClick={() => removeSet(set)}>
                                            <Trash2 className="text-muted-foreground" />
                                        </Button>
                                    </div>
                                    <CardDescription>
                                        {set.cards.length} cards · {formatDate(set.createdAt)}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div className="flex flex-wrap gap-1.5">
                                        {set.cards.slice(0, 5).map((c) => (
                                            <Badge key={c._id} variant="secondary">
                                                {c.front}
                                            </Badge>
                                        ))}
                                        {set.cards.length > 5 && <Badge variant="outline">+{set.cards.length - 5}</Badge>}
                                    </div>
                                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                        <Progress value={(known / set.cards.length) * 100} className="flex-1" />
                                        {known}/{set.cards.length} learned
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <Badge variant={set.dueCount ? "warning" : "success"}>{set.dueCount ? `${set.dueCount} due` : "All caught up"}</Badge>
                                        <Button size="sm" variant="outline" onClick={() => studySet(set)}>
                                            Study set
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

// One card at a time: click to flip, then "I knew it" or "Still learning"
function Review({ session, onClose }) {
    const [index, setIndex] = useState(0);
    const [flipped, setFlipped] = useState(false);
    const [saving, setSaving] = useState(false);
    const [stats, setStats] = useState({ known: 0, learning: 0 });
    const { cards } = session;
    const card = cards[index];

    useEffect(() => setFlipped(false), [index]);

    const answer = async (known) => {
        setSaving(true);
        try {
            await api(`/api/flashcards/${card.setId}/cards/${card._id}`, { method: "PATCH", body: { known } });
            setStats((s) => ({ ...s, [known ? "known" : "learning"]: s[known ? "known" : "learning"] + 1 }));
            setIndex((i) => i + 1);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    };

    if (!cards.length || index >= cards.length) {
        return (
            <div className="mx-auto max-w-xl pt-10">
                <EmptyState
                    icon={PartyPopper}
                    title={cards.length ? "Session done!" : "0 cards due today, come back tomorrow"}
                    text={cards.length ? `${stats.known} known, ${stats.learning} still learning. Cards you knew come back later; the others come back tomorrow.` : "New cards and the ones you are still learning will be due again soon."}
                    action={<Button onClick={onClose}>Back to flashcards</Button>}
                />
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-xl">
            <div className="mb-4 flex items-center justify-between gap-4">
                <Button variant="ghost" size="sm" onClick={onClose}>
                    ← Back
                </Button>
                <span className="text-sm text-muted-foreground">
                    {index + 1} / {cards.length}
                </span>
            </div>
            <Progress value={(index / cards.length) * 100} className="mb-6" />
            <p className="mb-3 text-center text-sm text-muted-foreground">{session.title}</p>

            <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className={cn("flip-card block h-72 w-full cursor-pointer text-left", flipped && "flipped")}
                aria-label={flipped ? "Show the word" : "Show the meaning"}
            >
                <div className="flip-inner relative h-full w-full">
                    <div className="flip-face absolute inset-0 flex flex-col items-center justify-center rounded-2xl border bg-card p-6 shadow-sm">
                        <Badge variant="outline" className="mb-4">{card.partOfSpeech}</Badge>
                        <p className="text-center text-3xl font-bold text-primary">{card.front}</p>
                        <p className="mt-6 text-xs text-muted-foreground">Click to flip</p>
                    </div>
                    <div className="flip-face flip-back absolute inset-0 flex flex-col items-center justify-center rounded-2xl border bg-secondary p-6 shadow-sm">
                        <p className="text-center text-2xl font-semibold">{card.back}</p>
                        {card.example && <p className="mt-4 text-center text-sm italic text-secondary-foreground">“{card.example}”</p>}
                        {card.page && <p className="mt-4 text-xs text-muted-foreground">From page {card.page}</p>}
                    </div>
                </div>
            </button>

            <div className="mt-6 grid grid-cols-2 gap-3">
                <Button variant="outline" size="lg" disabled={saving} onClick={() => answer(false)}>
                    <X /> Still learning
                </Button>
                <Button size="lg" disabled={saving} onClick={() => answer(true)}>
                    <Check /> I knew it
                </Button>
            </div>
            <p className="mt-3 text-center text-xs text-muted-foreground">Box {card.box} of 5 · knowing a card moves it up a box and spaces out its next review</p>
        </div>
    );
}
