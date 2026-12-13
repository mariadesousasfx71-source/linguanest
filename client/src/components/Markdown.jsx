import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Some models write citations in their own style, e.g. 【1†L13-L15】 instead of [1].
// Turn those into the plain [1] the citation chips use, so answers read cleanly.
const cleanCitations = (text = "") => text.replace(/【\s*(\d+)[^】]*】/g, "[$1]");

export default function Markdown({ children }) {
    return (
        <div className="prose-chat text-sm leading-relaxed">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{cleanCitations(String(children ?? ""))}</ReactMarkdown>
        </div>
    );
}
