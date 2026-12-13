import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";

// Shows a skeleton while the saved token is checked, and sends logged-out users to /login
export default function ProtectedRoute() {
    const { user, checking } = useAuth();
    const location = useLocation();

    if (checking) {
        return (
            <div className="mx-auto max-w-5xl space-y-4 p-6">
                <Skeleton className="h-10 w-48" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
            </div>
        );
    }
    if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    return <Outlet />;
}
