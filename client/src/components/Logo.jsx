// LinguaNest mark: a nest of three speech bubbles
export default function Logo({ className = "size-8" }) {
    return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
            <rect width="32" height="32" rx="9" fill="var(--primary)" />
            <path d="M7 11.5a3.5 3.5 0 0 1 3.5-3.5h7a3.5 3.5 0 0 1 3.5 3.5v3a3.5 3.5 0 0 1-3.5 3.5H13l-3.5 3v-3.2A3.5 3.5 0 0 1 7 14.5z" fill="#fff" />
            <path d="M15 20.5h4l3.5 3v-3.1a3.5 3.5 0 0 0 2.5-3.4v-3a3.5 3.5 0 0 0-2-3.2" fill="none" stroke="oklch(0.85 0.12 85)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}
