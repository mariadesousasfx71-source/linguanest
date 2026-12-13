import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import AuthShell from "@/components/AuthShell";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export default function Login() {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    if (user) return <Navigate to="/library" replace />;

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        setBusy(true);
        try {
            await login(form.email, form.password);
            navigate(location.state?.from || "/library", { replace: true });
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <AuthShell title="Welcome back" text="Log in to keep learning from your own material.">
            <Card>
                <CardContent>
                    <form onSubmit={submit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input id="email" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input id="password" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                        </div>
                        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
                        <Button type="submit" className="w-full" disabled={busy}>
                            {busy && <Loader2 className="animate-spin" />} Log in
                        </Button>
                    </form>
                    <p className="mt-5 text-center text-sm text-muted-foreground">
                        New here?{" "}
                        <Link to="/register" className="font-medium text-primary hover:underline">
                            Create an account
                        </Link>
                    </p>
                </CardContent>
            </Card>
        </AuthShell>
    );
}
