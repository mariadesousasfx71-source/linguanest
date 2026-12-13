import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// A styled native <select>: works with the keyboard and on phones without extra code
function NativeSelect({ className, children, ...props }) {
    return (
        <div className={cn("relative", className)}>
            <select
                data-slot="select"
                className="h-9 w-full appearance-none rounded-md border border-input bg-card pr-8 pl-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
                {...props}
            >
                {children}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        </div>
    );
}

export { NativeSelect };
