import multer from "multer";

// Turns a multer error into a clear 400 message for the error handler
function badRequest(message) {
    const err = new Error(message);
    err.status = 400;
    err.expose = true;
    return err;
}

// PDFs: memory only (never saved to disk), max 10 MB, one file
const pdfMulter = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) =>
        file.mimetype === "application/pdf" ? cb(null, true) : cb(badRequest("Only PDF files are allowed")),
}).single("file");

export function uploadPdf(req, res, next) {
    pdfMulter(req, res, (err) => {
        if (err?.code === "LIMIT_FILE_SIZE") return next(badRequest("The PDF is too large. The limit is 10 MB."));
        if (err) return next(err.status ? err : badRequest(err.message));
        if (!req.file) return next(badRequest("Choose a PDF file to upload"));
        // A renamed file can lie about its type: a real PDF starts with "%PDF"
        if (req.file.buffer.subarray(0, 4).toString() !== "%PDF") {
            return next(badRequest("This file is not a real PDF"));
        }
        next();
    });
}

// Voice recordings: max 5 MB, audio types only
const audioMulter = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) =>
        file.mimetype.startsWith("audio/") || file.mimetype === "video/webm" // some browsers label webm audio as video
            ? cb(null, true)
            : cb(badRequest("Only audio recordings are allowed")),
}).single("audio");

export function uploadAudio(req, res, next) {
    audioMulter(req, res, (err) => {
        if (err?.code === "LIMIT_FILE_SIZE") return next(badRequest("The recording is too long. Keep it under 30 seconds."));
        if (err) return next(err.status ? err : badRequest(err.message));
        if (!req.file) return next(badRequest("No recording was sent"));
        next();
    });
}
