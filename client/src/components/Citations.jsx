import { FileText } from "lucide-react";

// Citation chips under an answer: "[1] Grammar Guide, p. 12"
export function getCitations(message) {
    const found = (message.annotations || []).find((a) => a && Array.isArray(a.citations));
    return found ? found.citations : [];
}

// The fixed sentence the prompts use when the material does not cover the question.
// Pages were still retrieved, but none were used, so showing them as sources would mislead.
const NOT_FOUND = /couldn.t find that in your material/i;

export default function Citations({ citations, answer = "" }) {
    if (!citations?.length || NOT_FOUND.test(answer)) return null;
    return (
        <div className="mt-3 flex flex-wrap gap-1.5">
            {citations.map((c) => (
                <span
                    key={c.n}
                    title={c.text || `${c.title}, page ${c.page}`}
                    className="inline-flex items-center gap-1 rounded-full border bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground"
                >
                    <FileText className="size-3" />
                    <span className="font-semibold">[{c.n}]</span> {c.title}, p. {c.page}
                </span>
            ))}
        </div>
    );
}
