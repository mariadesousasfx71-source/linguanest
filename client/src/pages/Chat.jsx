import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useChat } from "@ai-sdk/react";
import { toast } from "sonner";
import { MessageSquare, Plus, Send, Trash2, RotateCw, BookOpen } from "lucide-react";
import { api, API_URL, getToken } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { cn, formatDate, readStreamError as readError } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorBox } from "@/components/States";
import Markdown from "@/components/Markdown";
import Citations, { getCitations } from "@/components/Citations";
import TypingDots from "@/components/TypingDots";

export default function Chat() {
    const { id } = useParams();
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const list = useApi("/api/conversations");
    const docs = useApi("/api/documents");
    const readyDocs = (docs.data?.documents || []).filter((d) => d.status === "ready");

    const newChat = async (documentId = null) => {
        try {
            const { conversation } = await api("/api/conversations", { method: "POST", body: { documentId } });
            await list.reload({ quiet: true });
            navigate(`/chat/${conversation._id}`);
        } catch (err) {
            toast.error(err.message);
        }
    };

    // /chat?doc=<id> (from the Library's "Chat" button): start a chat scoped to that document
    const docParam = params.get("doc");
    useEffect(() => {
        if (!id && docParam) newChat(docParam);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [docParam]);

    const remove = async (conversationId) => {
        if (!window.confirm("Delete this conversation?")) return;
        try {
            await api(`/api/conversations/${conversationId}`, { method: "DELETE" });
            list.reload({ quiet: true });
            if (conversationId === id) navigate("/chat");
        } catch (err) {
            toast.error(err.message);
        }
    };

    const conversations = list.data?.conversations || [];

    return (
        <div className="mx-auto flex max-w-6xl flex-col gap-4 lg:h-[calc(100vh-4rem)] lg:flex-row">
            {/* Saved conversations */}
            <aside className={cn("w-full shrink-0 lg:w-64", id && "hidden lg:block")}>
                <Button className="mb-3 w-full" onClick={() => newChat()}>
                    <Plus /> New chat
                </Button>
                {list.loading ? (
                    <div className="space-y-2">
                        <Skeleton className="h-12" />
                        <Skeleton className="h-12" />
                    </div>
                ) : list.error ? (
                    <ErrorBox message={list.error} onRetry={list.reload} />
                ) : conversations.length === 0 ? (
                    <p className="px-2 text-sm text-muted-foreground">No conversations yet.</p>
                ) : (
                    <ul className="space-y-1 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto">
                        {conversations.map((c) => (
                            <li key={c._id} className="group flex items-center">
                                <Link
                                    to={`/chat/${c._id}`}
                                    className={cn("min-w-0 flex-1 rounded-md px-3 py-2 hover:bg-secondary", c._id === id && "bg-secondary text-primary")}
                                >
                                    <p className="truncate text-sm font-medium">{c.title}</p>
                                    <p className="text-xs text-muted-foreground">{formatDate(c.updatedAt)}</p>
                                </Link>
                                <Button variant="ghost" size="icon" className="opacity-60 group-hover:opacity-100" aria-label="Delete conversation" onClick={() => remove(c._id)}>
                                    <Trash2 className="size-4" />
                                </Button>
                            </li>
                        ))}
                    </ul>
                )}
            </aside>

            <section className="flex min-h-[70vh] min-w-0 flex-1 flex-col">
                {id ? (
                    <ConversationLoader key={id} id={id} docs={readyDocs} onSaved={() => list.reload({ quiet: true })} />
                ) : (
                    <div className="flex flex-1 items-center">
                        <EmptyState
                            icon={MessageSquare}
                            title="Ask your material anything"
                            text="Answers come only from your uploaded documents, with page citations."
                            action={
                                readyDocs.length ? (
                                    <Button onClick={() => newChat()}>
                                        <Plus /> Start a chat
                                    </Button>
                                ) : (
                                    <Button asChild variant="outline">
                                        <Link to="/library">
                                            <BookOpen /> Upload a document first
                                        </Link>
                                    </Button>
                                )
                            }
                        />
                    </div>
                )}
            </section>
        </div>
    );
}

// Loads one conversation (another user's id gets 404 -> "not found")
function ConversationLoader({ id, docs, onSaved }) {
    const { data, loading, error, reload } = useApi(`/api/conversations/${id}`);
    if (loading)
        return (
            <div className="space-y-3">
                <Skeleton className="h-10 w-1/2" />
                <Skeleton className="h-24" />
                <Skeleton className="h-24" />
            </div>
        );
    if (error) return <ErrorBox message={error} onRetry={reload} />;
    return <ChatWindow conversation={data.conversation} docs={docs} onSaved={onSaved} />;
}

function ChatWindow({ conversation, docs, onSaved }) {
    const { user } = useAuth();
    const [scope, setScope] = useState(conversation.documentId || "");
    const bottom = useRef(null);

    const { messages, input, setInput, handleInputChange, handleSubmit, status, error, reload } = useChat({
        api: `${API_URL}/api/chat`,
        id: conversation._id,
        initialMessages: conversation.messages.map((m, i) => ({
            id: String(i),
            role: m.role,
            content: m.content,
            annotations: [{ citations: m.citations }],
        })),
        headers: { Authorization: `Bearer ${getToken()}` },
        body: { conversationId: conversation._id, documentId: scope || null },
        onFinish: onSaved,
    });

    const busy = status === "submitted" || status === "streaming";

    useEffect(() => {
        bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }, [messages, status]);

    const changeScope = async (value) => {
        setScope(value);
        api(`/api/conversations/${conversation._id}`, { method: "PATCH", body: { documentId: value || null } }).catch(() => {});
    };

    const onKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (input.trim() && !busy) handleSubmit();
        }
    };

    const suggestions = [
        `How do I say "I am hungry" in ${user.targetLanguage}?`,
        "Explain the first grammar rule in my material with examples.",
        "List 5 useful words from my vocabulary list.",
    ];

    return (
        <Card className="flex flex-1 flex-col gap-0 overflow-hidden py-0">
            <div className="flex flex-col gap-2 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                    <Link to="/chat" className="text-sm text-primary lg:hidden">
                        ← Chats
                    </Link>
                    <h2 className="truncate font-semibold">{conversation.title}</h2>
                </div>
                <NativeSelect className="sm:w-64" value={scope} onChange={(e) => changeScope(e.target.value)} aria-label="Which documents to search">
                    <option value="">All my documents</option>
                    {docs.map((d) => (
                        <option key={d._id} value={d._id}>
                            {d.title}
                        </option>
                    ))}
                </NativeSelect>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5">
                {messages.length === 0 && (
                    <div className="py-6 text-center">
                        <p className="text-sm text-muted-foreground">Try one of these:</p>
                        <div className="mt-3 flex flex-col items-center gap-2">
                            {suggestions.map((s) => (
                                <button key={s} onClick={() => setInput(s)} className="rounded-full border bg-background px-4 py-1.5 text-sm hover:bg-secondary">
                                    {s}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {messages.map((m) => (
                    <div key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                        <div
                            className={cn(
                                "max-w-[85%] rounded-2xl px-4 py-2.5",
                                m.role === "user" ? "bg-primary text-primary-foreground" : "border bg-background"
                            )}
                        >
                            {m.role === "user" ? <p className="text-sm whitespace-pre-wrap">{m.content}</p> : <Markdown>{m.content}</Markdown>}
                            {m.role === "assistant" && <Citations citations={getCitations(m)} answer={m.content} />}
                        </div>
                    </div>
                ))}

                {status === "submitted" && <TypingDots label="Searching your material" />}

                {error && (
                    <div className="flex items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                        <span className="flex-1">{readError(error)}</span>
                        <Button variant="outline" size="sm" onClick={() => reload()}>
                            <RotateCw /> Retry
                        </Button>
                    </div>
                )}
                <div ref={bottom} />
            </div>

            <form onSubmit={handleSubmit} className="flex items-end gap-2 border-t p-3">
                <Textarea
                    value={input}
                    onChange={handleInputChange}
                    onKeyDown={onKeyDown}
                    rows={1}
                    placeholder={`Ask about your ${user.targetLanguage} material…`}
                    className="max-h-40 min-h-10 resize-none"
                    aria-label="Your question"
                />
                <Button type="submit" size="icon" disabled={busy || !input.trim()} aria-label="Send">
                    <Send />
                </Button>
            </form>
        </Card>
    );
}
