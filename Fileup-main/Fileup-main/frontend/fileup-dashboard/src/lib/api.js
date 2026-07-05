import { getSupabaseClient } from "./supabase";

export const MAX_STORAGE_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB

// ── Utility helpers ──────────────────────────────────────────────

export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / 1024 ** index;
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function formatDate(value) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

function getExt(fileName) {
  const idx = fileName.lastIndexOf(".");
  return idx < 0 ? "unknown" : fileName.slice(idx + 1).toLowerCase();
}

// ── Session helpers ──────────────────────────────────────────────

async function ensureSession() {
  const client = await getSupabaseClient();
  const { data, error } = await client.auth.getSession();

  if (error) {
    console.error("[FileUp] getSession error:", error.message);
    return { client, session: null };
  }

  let session = data?.session;

  if (!session) {
    console.warn("[FileUp] No session found");
    return { client, session: null };
  }

  // Proactively refresh if expiring within 60 s
  const nowSec = Math.floor(Date.now() / 1000);
  if (session.expires_at && session.expires_at - nowSec < 60) {
    console.log("[FileUp] Token expiring soon, refreshing...");
    const { data: refreshed, error: rErr } = await client.auth.refreshSession();
    if (!rErr && refreshed?.session) {
      session = refreshed.session;
      console.log("[FileUp] Session refreshed, new expiry:", session.expires_at);
    } else {
      console.error("[FileUp] Token refresh failed:", rErr?.message);
    }
  }

  console.log("[FileUp] Session OK:", session.user?.email);
  return { client, session };
}

/**
 * Get the Supabase access token for authenticating with the backend API.
 * The backend accepts Supabase tokens via its requireAuth middleware.
 */
async function getAuthToken() {
  const { session } = await ensureSession();
  if (!session) {
    throw new Error("Not authenticated. Please log in again.");
  }
  return session.access_token;
}

/**
 * Helper to call the backend API with proper auth headers.
 */
async function apiFetch(path, options = {}) {
  const token = await getAuthToken();
  const res = await fetch(path, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }

  return res;
}

export async function getSessionUser() {
  const { client, session } = await ensureSession();
  if (!session) return null;

  const { data, error } = await client.auth.getUser();
  if (error || !data?.user) {
    console.error("[FileUp] getUser failed:", error?.message);
    return null;
  }

  console.log("[FileUp] Current user:", data.user.email, data.user.id);
  return data.user;
}

// ── File listing (via backend API — encrypted metadata) ──────────

export async function listFiles(userId, { page = 1, pageSize = 50, search = "" } = {}) {
  console.log("[FileUp] Listing files via backend API");

  const res = await apiFetch("/api/files");
  const { files } = await res.json();

  const rows = (files || []).map((f) => ({
    id: f.id,
    user_id: userId,
    file_name: f.original_name,
    storage_path: f.id, // use file ID as reference for download/delete
    size: f.size_bytes || 0,
    mime_type: f.mime_type || "application/octet-stream",
    is_encrypted: true,
    version: f.latest_version || 1,
    type: getExt(f.original_name),
    created_at: f.created_at,
    updated_at: f.created_at,
  }));

  // Client-side search
  const q = search.trim().toLowerCase();
  const filtered = q ? rows.filter((r) => r.file_name.toLowerCase().includes(q)) : rows;

  const offset = (page - 1) * pageSize;
  const paged = filtered.slice(offset, offset + pageSize);

  console.log("[FileUp] Found", rows.length, "files, returning", paged.length);
  return { rows: paged, hasMore: offset + paged.length < filtered.length };
}

// ── Storage usage ────────────────────────────────────────────────

export async function getTotalStorageUsed(userId) {
  try {
    const res = await apiFetch("/api/files");
    const { files } = await res.json();
    return (files || []).reduce((sum, f) => sum + Number(f.size_bytes || 0), 0);
  } catch {
    return 0;
  }
}

// ── Upload (via backend API — files are encrypted server-side) ───

export async function uploadFiles(userId, files, _existingRows = []) {
  const { session } = await ensureSession();

  if (!session) {
    console.error("[FileUp] Upload blocked: no session. Redirecting.");
    window.location.href = "/frontend/login_page/index.html";
    throw new Error("Session expired. Please log in again.");
  }

  console.log("[FileUp] Starting encrypted upload for", files.length, "file(s)");

  const uploaded = [];

  for (const file of files) {
    console.log("[FileUp] Uploading:", file.name, "(", file.size, "bytes) via backend encryption");

    const formData = new FormData();
    formData.append("file", file);

    const res = await apiFetch("/api/files/upload", {
      method: "POST",
      body: formData,
      // Don't set Content-Type — browser will set multipart boundary automatically
    });

    const { file: created } = await res.json();
    console.log("[FileUp] Encrypted upload success:", file.name, "-> id:", created.id);
    uploaded.push(created.id);
  }

  return uploaded;
}

// ── Delete (via backend API) ─────────────────────────────────────

export async function deleteFile(fileId, userId) {
  console.log("[FileUp] Deleting file:", fileId);

  await apiFetch(`/api/files/${fileId}`, { method: "DELETE" });

  console.log("[FileUp] Delete success:", fileId);
}

// ── Download (via backend API — decrypted server-side) ───────────

export async function createDownloadUrl(fileId) {
  // Return info so useFileActions can fetch with auth header
  const token = await getAuthToken();
  return {
    url: `/api/files/${fileId}/download`,
    needsAuth: true,
    token,
  };
}

// ── Shares (stub — not yet implemented for encrypted files) ──────

export async function createShareLink({ userId, file, expiresHours, password }) {
  // TODO: implement backend share endpoint for encrypted files
  throw new Error("Sharing encrypted files is not yet supported. Coming soon!");
}

export async function listShares(userId) {
  return [];
}

export async function renameFile(userId, fileId, newVisibleName, existingRows) {
  // TODO: implement backend rename endpoint
  throw new Error("Rename is not yet supported for encrypted files. Coming soon!");
}

export async function revokeShare(shareId, userId) {
  return;
}

export async function incrementShareDownload(shareId, userId, currentCount) {
  return;
}

// ── File Versioning ──────────────────────────────────────────────

/**
 * List all versions of a file.
 */
export async function listFileVersions(fileId) {
  console.log("[FileUp] Fetching versions for file:", fileId);
  const res = await apiFetch(`/api/files/${fileId}/versions`);
  const data = await res.json();
  return data; // { file_id, file_name, latest_version, versions: [...] }
}

/**
 * Get a download URL + token for a specific version.
 */
export async function createVersionDownloadUrl(fileId, versionId) {
  const token = await getAuthToken();
  return {
    url: `/api/files/${fileId}/versions/${versionId}/download`,
    needsAuth: true,
    token,
  };
}

/**
 * Restore a previous version as the latest.
 */
export async function restoreFileVersion(fileId, versionId) {
  console.log("[FileUp] Restoring version:", versionId, "for file:", fileId);
  const res = await apiFetch(`/api/files/${fileId}/versions/${versionId}/restore`, {
    method: "POST",
  });
  const data = await res.json();
  console.log("[FileUp] Restore success — new version:", data.new_version);
  return data; // { success, new_version, version_id }
}