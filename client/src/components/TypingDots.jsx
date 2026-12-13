export default function TypingDots({ label = "Thinking" }) {
    return (
        <div className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
            <span className="flex gap-1">
                {[0, 150, 300].map((d) => (
                    <span key={d} className="size-1.5 animate-bounce rounded-full bg-primary" style={{ animationDelay: `${d}ms` }} />
                ))}
            </span>
            {label}…
        </div>
    );
}
