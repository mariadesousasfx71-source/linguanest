import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

// Loads one API address and gives { data, loading, error, reload, setData }.
// Every page uses this for its loading skeleton, error box (with Retry) and empty state.
export function useApi(path, { skip = false } = {}) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(!skip);
    const [error, setError] = useState("");

    const reload = useCallback(
        async ({ quiet = false } = {}) => {
            if (!path) return;
            if (!quiet) setLoading(true);
            setError("");
            try {
                setData(await api(path));
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        },
        [path]
    );

    useEffect(() => {
        if (!skip) reload();
    }, [reload, skip]);

    return { data, loading, error, reload, setData };
}
