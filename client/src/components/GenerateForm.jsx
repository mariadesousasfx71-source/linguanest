import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";

// Shared by Flashcards and Quiz: make from one document, or from a topic across all documents
export default function GenerateForm({ docs, counts, defaultCount, busy, onGenerate, label }) {
    const [mode, setMode] = useState("document");
    const [documentId, setDocumentId] = useState("");
    const [topic, setTopic] = useState("");
    const [count, setCount] = useState(defaultCount);

    const submit = (e) => {
        e.preventDefault();
        const body = { count: Number(count) };
        if (mode === "document") body.documentId = documentId || docs[0]?._id;
        else body.topic = topic.trim();
        onGenerate(body);
    };

    const canSubmit = mode === "document" ? docs.length > 0 : topic.trim().length >= 2;

    return (
        <form onSubmit={submit} className="space-y-4">
            <div className="inline-flex rounded-lg bg-muted p-1 text-sm" role="tablist">
                {[
                    ["document", "From a document"],
                    ["topic", "From a topic"],
                ].map(([value, text]) => (
                    <button
                        key={value}
                        type="button"
                        role="tab"
                        aria-selected={mode === value}
                        onClick={() => setMode(value)}
                        className={`rounded-md px-3 py-1.5 ${mode === value ? "bg-card font-medium shadow-sm" : "text-muted-foreground"}`}
                    >
                        {text}
                    </button>
                ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
                {mode === "document" ? (
                    <div className="space-y-2">
                        <Label htmlFor="gen-doc">Document</Label>
                        <NativeSelect id="gen-doc" value={documentId} onChange={(e) => setDocumentId(e.target.value)} disabled={!docs.length}>
                            {docs.length ? docs.map((d) => <option key={d._id} value={d._id}>{d.title}</option>) : <option>No ready documents yet</option>}
                        </NativeSelect>
                    </div>
                ) : (
                    <div className="space-y-2">
                        <Label htmlFor="gen-topic">Topic</Label>
                        <Input id="gen-topic" placeholder="e.g. food and drink, past tense" value={topic} onChange={(e) => setTopic(e.target.value)} />
                    </div>
                )}
                <div className="space-y-2">
                    <Label htmlFor="gen-count">How many</Label>
                    <NativeSelect id="gen-count" value={count} onChange={(e) => setCount(e.target.value)}>
                        {counts.map((n) => <option key={n} value={n}>{n}</option>)}
                    </NativeSelect>
                </div>
            </div>
            <Button type="submit" disabled={busy || !canSubmit}>
                {busy ? <Loader2 className="animate-spin" /> : <Sparkles />} {busy ? "Generating… (about 10 seconds)" : label}
            </Button>
        </form>
    );
}
