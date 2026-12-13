import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

// Designed empty state: an icon, a sentence, and one action
export function EmptyState({ icon: Icon, title, text, action }) {
    return (
        <div className="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-12 text-center">
            {Icon && (
                <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
                    <Icon className="size-6" />
                </div>
            )}
            <h3 className="font-semibold">{title}</h3>
            {text && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

// Error box with a Retry button
export function ErrorBox({ message, onRetry }) {
    return (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center">
            <AlertTriangle className="size-5 shrink-0 text-destructive" />
            <p className="flex-1 text-sm text-destructive">{message}</p>
            {onRetry && (
                <Button variant="outline" size="sm" onClick={onRetry}>
                    <RotateCw /> Retry
                </Button>
            )}
        </div>
    );
}

// Loading skeleton for a list of cards
export function ListSkeleton({ rows = 3 }) {
    return (
        <div className="space-y-3">
            {Array.from({ length: rows }, (_, i) => (
                <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
        </div>
    );
}

export function PageHeader({ title, text, children }) {
    return (
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                {text && <p className="mt-1 text-sm text-muted-foreground">{text}</p>}
            </div>
            {children && <div className="flex flex-wrap gap-2">{children}</div>}
        </div>
    );
}
