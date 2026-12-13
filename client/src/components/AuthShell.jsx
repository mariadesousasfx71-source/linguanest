import Logo from "@/components/Logo";

// The frame around Login and Register
export default function AuthShell({ title, text, children }) {
    return (
        <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-secondary to-background p-4">
            <div className="w-full max-w-md">
                <div className="mb-6 flex flex-col items-center text-center">
                    <Logo className="size-12" />
                    <h1 className="mt-3 text-2xl font-bold">{title}</h1>
                    <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                </div>
                {children}
            </div>
        </main>
    );
}
