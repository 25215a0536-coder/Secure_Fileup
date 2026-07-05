import multer from "multer";
import { env } from "../config/env.js";

const allowedMimeTypes = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
  "text/plain",
  "application/zip",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
]);

const memoryStorage = multer.memoryStorage();

export const uploadSingleFile = multer({
  storage: memoryStorage,
  limits: {
    fileSize: env.maxFileSizeBytes
  },
  fileFilter: (_req, file, cb) => {
    // Best practice: allowlist MIME types rather than blocklist unknown types.
    if (!allowedMimeTypes.has(file.mimetype)) {
      return cb(new Error("Unsupported file type."));
    }

    return cb(null, true);
  }
}).single("file");
