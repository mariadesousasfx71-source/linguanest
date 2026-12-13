import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { BookOpen, FileText, Loader2, Trash2, Upload, MessageSquare } from "lucide-react";
import { api } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { useLanguages } from "@/hooks/useLanguages";
import { formatDate, formatSize, cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { EmptyState, ErrorBox, ListSkeleton, PageHeader } from "@/components/States";

const MAX_BYTES = 10 * 1024 * 1024;

const STATUS = {
    processing: { label: "Processing", variant: "warning" },
    ready: { label: "Ready", variant: "success" },
    failed: { label: "Failed", variant: "destructive" },
};

export default function Library() {
    const { user } = useAuth();
    const languages = useLanguages();
    const { data, loading, error, reload } = useApi("/api/documents");
    const [language, setLanguage] = useState(user.targetLanguage);
    const [title, setTitle] = useState("");
    const [uploading, setUploading] = useState(false);
    const [dragging, setDragging] = useState(false);
    const fileInput = useRef(null);

    const documents = data?.documents || [];
    const anyProcessing = documents.some((d) => d.status === "processing");

    // Poll every 3 seconds while something is processing
    useEffect(() => {
        if (!anyProcessing) return;
        const timer = setInterval(() => reload({ quiet: true }), 3000);
        return () => clearInterval(timer);
    }, [anyProcessing, reload]);

    const upload = async (file) => {
        if (!file) return;
        // Quick checks in the browser; the API checks again (type, size and the %PDF bytes)
        if (file.type !== "application/pdf") return toast.error("Only PDF files are allowed");
        if (file.size > MAX_BYTES) return toast.error("The PDF is too large. The limit is 10 MB.");
        const form = new FormData();
        form.append("file", file);
        form.append("language", language);
        if (title.trim()) form.append("title", title.trim());
        setUploading(true);
        try {
            await api("/api/documents", { method: "POST", body: form });
            toast.success("Uploaded. Processing has started.");
            setTitle("");
            reload({ quiet: true });
        } catch (err) {
            toast.error(err.message);
        } finally {
            setUploading(false);
            if (fileInput.current) fileInput.current.value = "";
        }
    };

    const remove = async (doc) => {
        if (!window.confirm(`Delete "${doc.title}"? Its chunks are removed from search too.`)) return;
        try {
            await api(`/api/documents/${doc._id}`, { method: "DELETE" });
            toast.success("Document deleted");
            reload({ quiet: true });
        } catch (err) {
            toast.error(err.message);
        }
    };

    return (
        <div className="mx-auto max-w-5xl">
            <PageHeader title="Library" text={`Your ${user.targetLanguage} material: grammar guides, vocabulary lists and reading passages.`} />

            <Card className="mb-8 gap-4 p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="doc-title">Title (optional)</Label>
                        <Input id="doc-title" placeholder="e.g. French verbs A1" value={title} onChange={(e) => setTitle(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="doc-lang">Language of the material</Label>
                        <NativeSelect id="doc-lang" value={language} onChange={(e) => setLanguage(e.target.value)}>
                            {languages.map((l) => <option key={l}>{l}</option>)}
                        </NativeSelect>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    onDragOver={(e) => {
                        e.preventDefault();
                        setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                        e.preventDefault();
                        setDragging(false);
                        upload(e.dataTransfer.files[0]);
                    }}
                    disabled={uploading}
                    className={cn(
                        "flex w-full cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
                        dragging ? "border-primary bg-secondary" : "border-border hover:border-primary/50 hover:bg-muted"
                    )}
                >
                    {uploading ? <Loader2 className="size-8 animate-spin text-primary" /> : <Upload className="size-8 text-primary" />}
                    <span className="mt-3 font-medium">{uploading ? "Uploading…" : "Drop a PDF here, or click to choose"}</span>
                    <span className="mt-1 text-sm text-muted-foreground">PDF only, up to 10 MB, with selectable text</span>
                </button>
                <input ref={fileInput} type="file" accept="application/pdf" className="hidden" onChange={(e) => upload(e.target.files[0])} />
            </Card>

            {loading ? (
                <ListSkeleton />
            ) : error ? (
                <ErrorBox message={error} onRetry={reload} />
            ) : documents.length === 0 ? (
                <EmptyState icon={BookOpen} title="Upload your first grammar guide or vocabulary list" text="Once it is ready you can chat with it, make flashcards and quizzes, and practise speaking." />
            ) : (
                <ul className="space-y-3">
                    {documents.map((doc) => (
                        <li key={doc._id}>
                            <Card className="flex-row items-center gap-4 px-4 py-4">
                                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                                    <FileText className="size-5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="truncate font-medium">{doc.title}</p>
                                        <Badge variant={STATUS[doc.status].variant}>
                                            {doc.status === "processing" && <Loader2 className="animate-spin" />}
                                            {STATUS[doc.status].label}
                                        </Badge>
                                        <Badge variant="outline">{doc.language}</Badge>
                                    </div>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        {doc.status === "ready" && `${doc.pageCount} pages · ${doc.chunkCount} chunks · `}
                                        {formatSize(doc.size)} · {formatDate(doc.createdAt)}
                                    </p>
                                    {doc.status === "failed" && <p className="mt-1 text-xs text-destructive">{doc.error}</p>}
                                </div>
                                {doc.status === "ready" && (
                                    <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
                                        <Link to={`/chat?doc=${doc._id}`}>
                                            <MessageSquare /> Chat
                                        </Link>
                                    </Button>
                                )}
                                <Button variant="ghost" size="icon" aria-label={`Delete ${doc.title}`} onClick={() => remove(doc)}>
                                    <Trash2 className="text-muted-foreground" />
                                </Button>
                            </Card>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
