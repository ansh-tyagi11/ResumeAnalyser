import multer from "multer";
import path from "node:path";

const storage = multer.memoryStorage();

const allowedMimeTypes = new Set([
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const allowedExtensions = new Set([".pdf", ".doc", ".docx"]);

export const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024,
    },
    fileFilter: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        if (allowedMimeTypes.has(file.mimetype) || allowedExtensions.has(extension)) {
            cb(null, true);
        } else {
            const error = new Error("Only PDF, DOC, and DOCX files are allowed");
            error.status = 400;
            cb(error);
        }
    },
});
