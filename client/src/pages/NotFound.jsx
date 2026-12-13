import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Logo from "@/components/Logo";

export default function NotFound() {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
            <Logo className="size-12" />
            <h1 className="text-2xl font-bold">Page not found</h1>
            <p className="text-muted-foreground">This page does not exist, or it belongs to another account.</p>
            <Button asChild className="mt-2">
                <Link to="/library">Go to your library</Link>
            </Button>
        </main>
    );
}
