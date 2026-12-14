import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Mic, Square, Loader2, Volume2, Keyboard, Send, RotateCw, MicOff } from "lucide-react";
import { api } from "@/lib/api";
import { speak, stopSpeaking } from "@/lib/speech";
import { useRecorder, recordingName } from "@/hooks/useRecorder";
import { useApi } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { PageHeader } from "@/components/States";
import Citations from "@/components/Citations";

// The one big button follows the state: Idle -> Recording -> Transcribing -> Thinking -> Speaking -> Idle
const STATES = {
    idle: { label: "Tap to speak", className: "bg-primary text-primary-foreground hover:bg-primary/90" },
    recording: { label: "Recording… tap to stop", className: "bg-destructive text-white animate-pulse" },
    transcribing: { label: "Transcribing…", className: "bg-secondary text-secondary-foreground" },
    thinking: { label: "Thinking…", className: "bg-secondary text-secondary-foreground" },
    scoring: { label: "Scoring…", className: "bg-secondary text-secondary-foreground" },
    speaking: { label: "Speaking…", className: "bg-accent text-accent-foreground" },
    error: { label: "Try again", className: "bg-primary text-primary-foreground hover:bg-primary/90" },
};

export default function Voice() {
    const { user } = useAuth();
    const [mode, setMode] = useState("ask");

    return (
        <div className="mx-auto max-w-3xl">
            <PageHeader title="Voice" text="Ask your material out loud, or practise saying words from your flashcards." />
            <div className="mb-6 inline-flex rounded-lg bg-muted p-1 text-sm" role="tablist">
                {[
                    ["ask", "Ask"],
                    ["pronounce", "Pronounce"],
                ].map(([value, text]) => (
                    <button
                        key={value}
                        role="tab"
                        aria-selected={mode === value}
                        onClick={() => {
                            stopSpeaking();
                            setMode(value);
                        }}
                        className={cn("rounded-md px-4 py-1.5", mode === value ? "bg-card font-medium shadow-sm" : "text-muted-foreground")}
                    >
                        {text}
                    </button>
                ))}
            </div>
            {mode === "ask" ? <AskMode user={user} /> : <PronounceMode user={user} />}
        </div>
    );
}

function BigButton({ state, seconds, maxSeconds, onClick }) {
    const busy = ["transcribing", "thinking", "scoring", "speaking"].includes(state);
    const Icon = state === "recording" ? Square : busy ? (state === "speaking" ? Volume2 : Loader2) : Mic;
    return (
        <div className="flex flex-col items-center">
            <button
                type="button"
                onClick={onClick}
                disabled={busy && state !== "speaking"}
                className={cn("flex size-36 items-center justify-center rounded-full shadow-lg transition-all disabled:cursor-wait", STATES[state].className)}
                aria-label={STATES[state].label}
            >
                <Icon className={cn("size-12", ["transcribing", "thinking", "scoring"].includes(state) && "animate-spin")} />
            </button>
            <p className="mt-4 font-medium" aria-live="polite">
                {STATES[state].label}
            </p>
            {state === "recording" && (
                <p className="text-sm text-muted-foreground tabular-nums">
                    0:{String(seconds).padStart(2, "0")} / 0:{maxSeconds}
                </p>
            )}
        </div>
    );
}

function AskMode({ user }) {
    const [state, setState] = useState("idle");
    const [message, setMessage] = useState("");
    const [transcript, setTranscript] = useState("");
    const [answer, setAnswer] = useState(null);
    const [typing, setTyping] = useState(false);
    const [typed, setTyped] = useState("");

    const ask = async (question) => {
        setTranscript(question);
        setState("thinking");
        try {
            const data = await api("/api/voice/ask", { method: "POST", body: { question } });
            setAnswer(data);
            setState("speaking");
            try {
                await speak(data.answer, user?.nativeLanguage);
            } catch {
                toast.error("Voice is unavailable right now, you can read the answer instead.");
            }
            setState("idle");
        } catch (err) {
            fail(err.message);
        }
    };

    const fail = (msg) => {
        setMessage(msg);
        setState("error");
        if (/unavailable/i.test(msg)) setTyping(true); // Whisper or TTS is down: offer the text box
    };

    const recorder = useRecorder(async (blob) => {
        setState("transcribing");
        const form = new FormData();
        form.append("audio", blob, recordingName(blob));
        form.append("mode", "ask");
        try {
            const { text } = await api("/api/voice/transcribe", { method: "POST", body: form });
            await ask(text);
        } catch (err) {
            fail(err.message);
        }
    });

    useEffect(() => {
        if (recorder.error) fail(recorder.error);
    }, [recorder.error]);

    const onButton = async () => {
        if (state === "recording") return recorder.stop();
        if (state === "speaking") {
            stopSpeaking();
            return setState("idle");
        }
        setMessage("");
        setAnswer(null);
        setTranscript("");
        if (await recorder.start()) setState("recording");
    };

    return (
        <Card>
            <CardContent className="flex flex-col items-center py-4">
                <BigButton state={state} seconds={recorder.seconds} maxSeconds={recorder.maxSeconds} onClick={onButton} />
                <p className="mt-3 max-w-sm text-center text-sm text-muted-foreground">
                    Ask in {user.nativeLanguage}, e.g. “How do I say I am hungry in {user.targetLanguage}?”
                </p>

                {message && (
                    <p role="alert" className="mt-4 flex items-center gap-2 rounded-lg bg-destructive/5 px-4 py-2 text-sm text-destructive">
                        <MicOff className="size-4 shrink-0" /> {message}
                    </p>
                )}

                {transcript && (
                    <div className="mt-6 w-full rounded-xl bg-muted p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">You said</p>
                        <p className="mt-1">{transcript}</p>
                    </div>
                )}
                {answer && (
                    <div className="mt-3 w-full rounded-xl border bg-background p-4">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">LinguaNest</p>
                            <Button variant="ghost" size="sm" onClick={() => speak(answer.answer, user?.nativeLanguage).catch(() => {})}>
                                <Volume2 /> Play again
                            </Button>
                        </div>
                        <p className="mt-1">{answer.answer}</p>
                        <Citations citations={answer.citations} answer={answer.answer} />
                    </div>
                )}

                <div className="mt-6 w-full">
                    {typing ? (
                        <form
                            className="flex gap-2"
                            onSubmit={(e) => {
                                e.preventDefault();
                                if (typed.trim()) ask(typed.trim());
                                setTyped("");
                            }}
                        >
                            <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type your question instead" aria-label="Type your question" />
                            <Button type="submit" size="icon" aria-label="Ask">
                                <Send />
                            </Button>
                        </form>
                    ) : (
                        <Button variant="link" className="mx-auto flex" onClick={() => setTyping(true)}>
                            <Keyboard /> Type instead
                        </Button>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

function PronounceMode({ user }) {
    const sets = useApi("/api/flashcards");
    const phrases = useMemo(() => {
        const list = [];
        for (const s of sets.data?.sets || []) {
            for (const c of s.cards) {
                list.push(c.front);
                if (c.example) list.push(c.example);
            }
        }
        return [...new Set(list)].slice(0, 200);
    }, [sets.data]);

    const [phrase, setPhrase] = useState("");
    const [custom, setCustom] = useState("");
    const [state, setState] = useState("idle");
    const [message, setMessage] = useState("");
    const [result, setResult] = useState(null);

    useEffect(() => {
        if (!phrase && phrases.length) setPhrase(phrases[0]);
    }, [phrases, phrase]);

    const expected = custom.trim() || phrase;

    const playCorrect = async () => {
        setState("speaking");
        try {
            await speak(expected, user?.targetLanguage);
        } catch {
            toast.error("Voice is unavailable right now.");
        }
        setState("idle");
    };

    const recorder = useRecorder(async (blob) => {
        setState("scoring");
        const form = new FormData();
        form.append("audio", blob, recordingName(blob));
        form.append("expected", expected);
        try {
            const data = await api("/api/voice/pronounce", { method: "POST", body: form });
            setResult(data);
            await playCorrect(); // then hear the correct version
        } catch (err) {
            setMessage(err.message);
            setState("error");
        }
    });

    useEffect(() => {
        if (recorder.error) {
            setMessage(recorder.error);
            setState("error");
        }
    }, [recorder.error]);

    const onButton = async () => {
        if (state === "recording") return recorder.stop();
        if (state === "speaking") {
            stopSpeaking();
            return setState("idle");
        }
        if (!expected) return toast.error("Choose or type a phrase first");
        setMessage("");
        setResult(null);
        if (await recorder.start()) setState("recording");
    };

    return (
        <Card>
            <CardContent className="space-y-6 py-2">
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="phrase">From your flashcards</Label>
                        <NativeSelect id="phrase" value={phrase} onChange={(e) => setPhrase(e.target.value)} disabled={!phrases.length}>
                            {phrases.length ? phrases.map((p) => <option key={p}>{p}</option>) : <option>No flashcards yet</option>}
                        </NativeSelect>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="custom">Or type a phrase</Label>
                        <Input id="custom" placeholder={user.targetLanguage === "French" ? "Je voudrais un café" : `A phrase in ${user.targetLanguage}`} value={custom} onChange={(e) => setCustom(e.target.value)} />
                    </div>
                </div>

                <div className="rounded-xl bg-secondary p-5 text-center">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Say this</p>
                    <p className="mt-1 text-2xl font-bold text-primary">{expected || "…"}</p>
                    <Button variant="ghost" size="sm" className="mt-2" disabled={!expected || state !== "idle"} onClick={playCorrect}>
                        <Volume2 /> Listen first
                    </Button>
                </div>

                <div className="flex flex-col items-center">
                    <BigButton state={state} seconds={recorder.seconds} maxSeconds={recorder.maxSeconds} onClick={onButton} />
                    {message && (
                        <p role="alert" className="mt-4 flex items-center gap-2 rounded-lg bg-destructive/5 px-4 py-2 text-sm text-destructive">
                            <MicOff className="size-4 shrink-0" /> {message}
                        </p>
                    )}
                </div>

                {result && (
                    <div className="rounded-xl border p-5 text-center">
                        <p className="text-4xl font-bold">{result.score}%</p>
                        <p className="text-sm text-muted-foreground">
                            {result.matched} of {result.total} words recognised
                        </p>
                        <p className="mt-4 flex flex-wrap justify-center gap-2 text-xl">
                            {result.words.map((w, i) => (
                                <span key={i} className={cn("rounded-md px-2 py-0.5", w.ok ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive")}>
                                    {w.word}
                                </span>
                            ))}
                        </p>
                        <p className="mt-4 text-sm text-muted-foreground">
                            Heard: “{result.heard}”
                        </p>
                        <Button variant="outline" size="sm" className="mt-3" onClick={onButton} disabled={state !== "idle"}>
                            <RotateCw /> Try again
                        </Button>
                        <p className="mt-3 text-xs text-muted-foreground">The score shows whether the words were understood, not your accent.</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
