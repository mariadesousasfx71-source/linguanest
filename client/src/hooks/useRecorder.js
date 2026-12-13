import { useCallback, useEffect, useRef, useState } from "react";

const MAX_SECONDS = 30;

// Records from the microphone with MediaRecorder. Stops by itself after 30 seconds.
// onRecorded(blob) is called when recording stops.
export function useRecorder(onRecorded) {
    const [recording, setRecording] = useState(false);
    const [seconds, setSeconds] = useState(0);
    const [error, setError] = useState("");
    const recorder = useRef(null);
    const timer = useRef(null);
    const callback = useRef(onRecorded);
    callback.current = onRecorded;

    const stop = useCallback(() => {
        clearInterval(timer.current);
        if (recorder.current?.state === "recording") recorder.current.stop();
        setRecording(false);
    }, []);

    const start = useCallback(async () => {
        setError("");
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
            setError("This browser cannot record audio. Try Chrome, Edge or Firefox, or type instead.");
            return false;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const rec = new MediaRecorder(stream);
            const chunks = [];
            rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
            rec.onstop = () => {
                stream.getTracks().forEach((t) => t.stop()); // turn the mic off
                const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
                if (blob.size > 0) callback.current(blob);
            };
            recorder.current = rec;
            rec.start();
            setSeconds(0);
            setRecording(true);
            timer.current = setInterval(() => {
                setSeconds((s) => {
                    if (s + 1 >= MAX_SECONDS) stop();
                    return s + 1;
                });
            }, 1000);
            return true;
        } catch (err) {
            setError(
                err.name === "NotAllowedError"
                    ? "Microphone is blocked. Click the lock icon in the address bar and allow the microphone."
                    : "No microphone found."
            );
            return false;
        }
    }, [stop]);

    useEffect(() => () => stop(), [stop]);

    return { recording, seconds, error, start, stop, maxSeconds: MAX_SECONDS };
}

// File name with the right extension, so the API and Whisper know the format
export const recordingName = (blob) => (blob.type.includes("mp4") ? "recording.mp4" : blob.type.includes("ogg") ? "recording.ogg" : "recording.webm");
