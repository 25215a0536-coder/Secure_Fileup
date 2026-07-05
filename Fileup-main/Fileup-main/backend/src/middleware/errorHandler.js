export function notFoundHandler(_req, res) {
  return res.status(404).json({ error: "Route not found." });
}

export function errorHandler(error, _req, res, _next) {
  const message = error?.message || "Internal server error";

  // Avoid leaking internal implementation details in production responses.
  if (message.toLowerCase().includes("unsupported file type")) {
    return res.status(415).json({ error: "Unsupported file type." });
  }

  if (message.toLowerCase().includes("file too large")) {
    return res.status(413).json({ error: "File exceeds maximum allowed size." });
  }

  if (message.toLowerCase().includes("duplicate") || message.toLowerCase().includes("unique")) {
    return res.status(409).json({ error: "Conflict with existing record." });
  }

  console.error("[backend-error]", error);
  return res.status(500).json({ error: "An unexpected error occurred." });
}
