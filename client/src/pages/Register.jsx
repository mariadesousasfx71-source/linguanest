import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLanguages } from "@/hooks/useLanguages";
import AuthShell from "@/components/AuthShell";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/select";

export default function Register() {
    const { user, register } = useAuth();
    const navigate = useNavigate();
    const languages = useLanguages();
    const [form, setForm] = useState({ name: "", email: "", password: "", targetLanguage: "French", nativeLanguage: "English" });
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    if (user) return <Navigate to="/library" replace />;
    const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        if (form.password.length < 8) return setError("Password must be at least 8 characters");
        if (form.targetLanguage === form.nativeLanguage) return setError("Pick a language to learn that is different from your own");
        setBusy(true);
        try {
            await register(form);
            navigate("/library", { replace: true });
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <AuthShell title="Create your account" text="Upload your study material and learn from it with AI.">
            <Card>
                <CardContent>
                    <form onSubmit={submit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Name</Label>
                            <Input id="name" autoComplete="name" required value={form.name} onChange={set("name")} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input id="email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input id="password" type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={set("password")} />
                            <p className="text-xs text-muted-foreground">At least 8 characters.</p>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="target">I am learning</Label>
                                <NativeSelect id="target" value={form.targetLanguage} onChange={set("targetLanguage")}>
                                    {languages.map((l) => <option key={l}>{l}</option>)}
                                </NativeSelect>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="native">My language</Label>
                                <NativeSelect id="native" value={form.nativeLanguage} onChange={set("nativeLanguage")}>
                                    {languages.map((l) => <option key={l}>{l}</option>)}
                                </NativeSelect>
                            </div>
                        </div>
                        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
                        <Button type="submit" className="w-full" disabled={busy}>
                            {busy && <Loader2 className="animate-spin" />} Create account
                        </Button>
                    </form>
                    <p className="mt-5 text-center text-sm text-muted-foreground">
                        Already have an account?{" "}
                        <Link to="/login" className="font-medium text-primary hover:underline">
                            Log in
                        </Link>
                    </p>
                </CardContent>
            </Card>
        </AuthShell>
    );
}
