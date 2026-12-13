import { NavLink, Outlet } from "react-router-dom";
import { BookOpen, MessageSquare, Layers, ListChecks, Mic, CalendarDays, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import Logo from "@/components/Logo";
import { cn } from "@/lib/utils";

const NAV = [
    { to: "/library", label: "Library", icon: BookOpen },
    { to: "/chat", label: "Chat", icon: MessageSquare },
    { to: "/flashcards", label: "Cards", icon: Layers },
    { to: "/quiz", label: "Quiz", icon: ListChecks },
    { to: "/voice", label: "Voice", icon: Mic },
    { to: "/plan", label: "Plan", icon: CalendarDays },
];

// Sidebar on a computer, bottom bar on a phone
export default function Layout() {
    const { user, logout } = useAuth();

    return (
        <div className="min-h-screen md:flex">
            <aside className="hidden w-60 shrink-0 flex-col border-r bg-card md:flex">
                <div className="flex items-center gap-2.5 px-5 py-5">
                    <Logo />
                    <span className="text-lg font-bold">LinguaNest</span>
                </div>
                <nav className="flex-1 space-y-1 px-3">
                    {NAV.map(({ to, label, icon: Icon }) => (
                        <NavLink
                            key={to}
                            to={to}
                            className={({ isActive }) =>
                                cn(
                                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
                                    isActive && "bg-secondary text-primary"
                                )
                            }
                        >
                            <Icon className="size-4" /> {label === "Cards" ? "Flashcards" : label}
                        </NavLink>
                    ))}
                </nav>
                <div className="border-t p-4">
                    <p className="truncate text-sm font-medium">{user.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                        Learning {user.targetLanguage} · from {user.nativeLanguage}
                    </p>
                    <Button variant="ghost" size="sm" className="mt-3 w-full justify-start" onClick={logout}>
                        <LogOut /> Log out
                    </Button>
                </div>
            </aside>

            <header className="flex items-center justify-between border-b bg-card px-4 py-3 md:hidden">
                <div className="flex items-center gap-2">
                    <Logo className="size-7" />
                    <span className="font-bold">LinguaNest</span>
                </div>
                <Button variant="ghost" size="sm" onClick={logout}>
                    <LogOut /> Log out
                </Button>
            </header>

            <main className="min-w-0 flex-1 px-4 pt-6 pb-24 sm:px-6 md:pb-8 lg:px-10">
                <Outlet />
            </main>

            <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 border-t bg-card md:hidden">
                {NAV.map(({ to, label, icon: Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        className={({ isActive }) =>
                            cn("flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground", isActive && "text-primary")
                        }
                    >
                        <Icon className="size-5" /> {label}
                    </NavLink>
                ))}
            </nav>
        </div>
    );
}
