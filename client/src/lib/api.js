// The API's address comes from client/.env (VITE_API_URL). On Vercel, set it in Project Settings.
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const TOKEN_KEY = "linguanest_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// AuthContext sets this, so any 401 from the API logs the user out
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn);

export const authHeaders = () => {
    const token = getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
};

// One helper for every request: adds the token, sends JSON (or FormData for uploads),
// and turns an error answer into an Error with the API's own message.
// Use { raw: true } to get the Response itself (for audio).
export async function api(path, { body, raw, headers, ...options } = {}) {
    const isForm = body instanceof FormData;
    const res = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
            ...(body && !isForm ? { "Content-Type": "application/json" } : {}),
            ...authHeaders(),
            ...headers,
        },
        body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });

    if (res.status === 401 && getToken()) onUnauthorized();
    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const err = new Error(data.error || `Request failed (${res.status})`);
        err.status = res.status;
        throw err;
    }
    if (raw) return res;
    return res.json().catch(() => ({}));
}
