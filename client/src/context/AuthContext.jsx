import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getToken, saveToken, clearToken, setUnauthorizedHandler } from "@/lib/api";

const AuthContext = createContext(null);

// Holds the logged-in user and token. The token is saved in localStorage so the session
// survives a refresh; on start the app asks /api/auth/me whether the token is still valid.
export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(getToken());
    const [checking, setChecking] = useState(Boolean(getToken()));

    const logout = useCallback(() => {
        clearToken();
        setToken(null);
        setUser(null);
        sessionStorage.clear(); // any cached data from this account
    }, []);

    useEffect(() => setUnauthorizedHandler(logout), [logout]);

    useEffect(() => {
        if (!token) return setChecking(false);
        api("/api/auth/me")
            .then((data) => setUser(data.user))
            .catch(() => logout())
            .finally(() => setChecking(false));
        // run once on start only
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const startSession = (data) => {
        saveToken(data.token);
        setToken(data.token);
        setUser(data.user);
    };

    const login = async (email, password) => startSession(await api("/api/auth/login", { method: "POST", body: { email, password } }));
    const register = async (form) => startSession(await api("/api/auth/register", { method: "POST", body: form }));
    const updateProfile = async (changes) => {
        const data = await api("/api/auth/me", { method: "PATCH", body: changes });
        setUser(data.user);
    };

    const value = useMemo(
        () => ({ user, token, checking, login, register, logout, updateProfile }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [user, token, checking, logout]
    );
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
