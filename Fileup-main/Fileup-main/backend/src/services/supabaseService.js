import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
import { env } from "../config/env.js";

const supabaseAdmin = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false
  }
});

const USERS_TABLE = "app_users";
const FILES_TABLE = "file_metadata";
const VERSIONS_TABLE = "file_versions";

export function getSupabaseAdminClient() {
  return supabaseAdmin;
}

export async function findUserByEmail(email) {
  const { data, error } = await supabaseAdmin
    .from(USERS_TABLE)
    .select("id, email, password_hash")
    .eq("email", email)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function createUser({ email, passwordHash }) {
  const payload = {
    id: crypto.randomUUID(),
    email,
    password_hash: passwordHash
  };

  const { data, error } = await supabaseAdmin
    .from(USERS_TABLE)
    .insert(payload)
    .select("id, email, created_at")
    .single();

  if (error) throw error;
  return data;
}

export async function insertEncryptedFileMetadata({
  userId,
  originalName,
  storagePath,
  mimeType,
  sizeBytes,
  ivB64,
  authTagB64,
  algorithm,
  keyDerivation
}) {
  const { data, error } = await supabaseAdmin
    .from(FILES_TABLE)
    .insert({
      id: crypto.randomUUID(),
      user_id: userId,
      original_name: originalName,
      storage_path: storagePath,
      mime_type: mimeType,
      size_bytes: sizeBytes,
      iv_b64: ivB64,
      auth_tag_b64: authTagB64,
      algorithm,
      key_salt_b64: keyDerivation?.saltB64 || null,
      key_iterations: keyDerivation?.iterations || null,
      key_digest: keyDerivation?.digest || null
    })
    .select(
      "id, user_id, original_name, mime_type, size_bytes, created_at, key_salt_b64, key_iterations, key_digest"
    )
    .single();

  if (error) throw error;
  return data;
}

export async function listUserFiles(userId) {
  const { data, error } = await supabaseAdmin
    .from(FILES_TABLE)
    .select("id, original_name, mime_type, size_bytes, created_at, latest_version")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getFileMetadataById(fileId, userId) {
  const { data, error } = await supabaseAdmin
    .from(FILES_TABLE)
    .select(
      "id, user_id, original_name, storage_path, mime_type, size_bytes, iv_b64, auth_tag_b64, algorithm, key_salt_b64, key_iterations, key_digest"
    )
    .eq("id", fileId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function uploadEncryptedObject(storagePath, encryptedBuffer) {
  console.log("[FileUp Storage] Uploading to bucket:", env.encryptedBucket, "path:", storagePath, "size:", encryptedBuffer.length, "bytes");

  const { error } = await supabaseAdmin.storage
    .from(env.encryptedBucket)
    .upload(storagePath, encryptedBuffer, {
      contentType: "application/octet-stream",
      upsert: false
    });

  if (error) {
    console.error("[FileUp Storage] Upload failed:", error.message, error.statusCode || "");
    throw error;
  }

  console.log("[FileUp Storage] Upload successful:", storagePath);
}

export async function downloadEncryptedObject(storagePath) {
  const { data, error } = await supabaseAdmin.storage
    .from(env.encryptedBucket)
    .download(storagePath);

  if (error) throw error;

  const arrayBuffer = await data.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export async function deleteEncryptedObject(storagePath) {
  const { error } = await supabaseAdmin.storage.from(env.encryptedBucket).remove([storagePath]);
  if (error) throw error;
}

export async function deleteFileMetadata(fileId, userId) {
  const { error } = await supabaseAdmin
    .from(FILES_TABLE)
    .delete()
    .eq("id", fileId)
    .eq("user_id", userId);

  if (error) throw error;
}

// ── File Version helpers ─────────────────────────────────────────

/**
 * Find an existing file by original name for a given user.
 * Used during upload to detect whether to create a new version.
 */
export async function findFileByName(userId, originalName) {
  const { data, error } = await supabaseAdmin
    .from(FILES_TABLE)
    .select("id, original_name, latest_version, storage_path, mime_type, size_bytes, iv_b64, auth_tag_b64, algorithm, key_salt_b64, key_iterations, key_digest")
    .eq("user_id", userId)
    .eq("original_name", originalName)
    .maybeSingle();

  if (error) throw error;
  return data;
}

/**
 * Insert a new row in file_versions.
 */
export async function insertFileVersion({
  fileId,
  versionNumber,
  storagePath,
  mimeType,
  sizeBytes,
  ivB64,
  authTagB64,
  algorithm,
  keyDerivation,
  checksumHash,
}) {
  const { data, error } = await supabaseAdmin
    .from(VERSIONS_TABLE)
    .insert({
      id: crypto.randomUUID(),
      file_id: fileId,
      version_number: versionNumber,
      storage_path: storagePath,
      mime_type: mimeType,
      size_bytes: sizeBytes,
      iv_b64: ivB64,
      auth_tag_b64: authTagB64,
      algorithm,
      key_salt_b64: keyDerivation?.saltB64 || null,
      key_iterations: keyDerivation?.iterations || null,
      key_digest: keyDerivation?.digest || null,
      checksum_hash: checksumHash || null,
    })
    .select("id, version_number, storage_path, size_bytes, upload_date, checksum_hash")
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update the latest_version & encryption metadata on the parent file record.
 */
export async function updateFileLatestVersion(fileId, userId, {
  versionNumber,
  storagePath,
  mimeType,
  sizeBytes,
  ivB64,
  authTagB64,
  algorithm,
  keyDerivation,
}) {
  const { error } = await supabaseAdmin
    .from(FILES_TABLE)
    .update({
      latest_version: versionNumber,
      storage_path: storagePath,
      mime_type: mimeType,
      size_bytes: sizeBytes,
      iv_b64: ivB64,
      auth_tag_b64: authTagB64,
      algorithm,
      key_salt_b64: keyDerivation?.saltB64 || null,
      key_iterations: keyDerivation?.iterations || null,
      key_digest: keyDerivation?.digest || null,
    })
    .eq("id", fileId)
    .eq("user_id", userId);

  if (error) throw error;
}

/**
 * List all versions of a file, newest first. Enforces ownership via file_id + user_id join.
 */
export async function listFileVersions(fileId, userId) {
  // First verify the file belongs to the user
  const file = await getFileMetadataById(fileId, userId);
  if (!file) return null; // not found or not owner

  const { data, error } = await supabaseAdmin
    .from(VERSIONS_TABLE)
    .select("id, version_number, storage_path, mime_type, size_bytes, upload_date, checksum_hash, iv_b64, auth_tag_b64, algorithm, key_salt_b64, key_iterations, key_digest")
    .eq("file_id", fileId)
    .order("version_number", { ascending: false });

  if (error) throw error;
  return { file, versions: data || [] };
}

/**
 * Get a specific version record by its ID, with ownership check.
 */
export async function getFileVersionById(versionId, fileId, userId) {
  // Verify file ownership
  const file = await getFileMetadataById(fileId, userId);
  if (!file) return null;

  const { data, error } = await supabaseAdmin
    .from(VERSIONS_TABLE)
    .select("id, version_number, storage_path, mime_type, size_bytes, upload_date, checksum_hash, iv_b64, auth_tag_b64, algorithm, key_salt_b64, key_iterations, key_digest")
    .eq("id", versionId)
    .eq("file_id", fileId)
    .maybeSingle();

  if (error) throw error;
  return data ? { file, version: data } : null;
}

/**
 * Delete all version records for a file (cascade will handle this if ON DELETE CASCADE is set).
 */
export async function deleteAllFileVersions(fileId) {
  const { error } = await supabaseAdmin
    .from(VERSIONS_TABLE)
    .delete()
    .eq("file_id", fileId);

  if (error) throw error;
}

/**
 * List all version storage paths for cleanup during file deletion.
 */
export async function listVersionStoragePaths(fileId) {
  const { data, error } = await supabaseAdmin
    .from(VERSIONS_TABLE)
    .select("storage_path")
    .eq("file_id", fileId);

  if (error) throw error;
  return (data || []).map(v => v.storage_path);
}
