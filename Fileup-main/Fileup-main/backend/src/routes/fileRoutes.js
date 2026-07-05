import crypto from "crypto";
import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { uploadSingleFile } from "../middleware/uploadMiddleware.js";
import {
  downloadEncryptedObject,
  getFileMetadataById,
  insertEncryptedFileMetadata,
  listUserFiles,
  uploadEncryptedObject,
  findFileByName,
  insertFileVersion,
  updateFileLatestVersion,
  listFileVersions,
  getFileVersionById,
  listVersionStoragePaths,
  deleteEncryptedObject,
  deleteFileMetadata,
} from "../services/supabaseService.js";
import {
  decryptBuffer,
  DecryptionAuthError,
  encryptBuffer,
  resolveFileDecryptionKey,
  resolveFileEncryptionKey
} from "../utils/encryption.js";

const router = express.Router();

function sanitizeFileName(name) {
  const normalized = String(name || "file").trim();

  // Remove path separators and control chars to avoid object key/path confusion.
  const sanitized = normalized
    .replace(/[\\/\x00-\x1F\x7F]/g, "_")
    .replace(/\s+/g, " ")
    .slice(0, 180);

  return sanitized || "file";
}

function runUploadMiddleware(req, res) {
  return new Promise((resolve, reject) => {
    uploadSingleFile(req, res, (error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const files = await listUserFiles(req.user.id);
    return res.json({ files });
  } catch (error) {
    return next(error);
  }
});

router.post("/upload", async (req, res, next) => {
  try {
    await runUploadMiddleware(req, res);

    if (!req.file) {
      return res.status(400).json({ error: "File is required in multipart form field 'file'." });
    }

    console.log("[FileUp Upload] User:", req.user.email, "| File:", req.file.originalname, "| Size:", req.file.size, "bytes | MIME:", req.file.mimetype);

    const filePassword = req.headers["x-file-password"]
      ? String(req.headers["x-file-password"])
      : undefined;

    const { key, keyDerivation } = resolveFileEncryptionKey({
      userId: req.user.id,
      filePassword
    });

    // Encryption is always performed before storage upload.
    const { encryptedBuffer, metadata } = encryptBuffer(req.file.buffer, key);

    // Compute SHA-256 checksum of the original file for integrity tracking.
    const checksumHash = crypto.createHash("sha256").update(req.file.buffer).digest("hex");

    const safeOriginalName = sanitizeFileName(req.file.originalname);

    // ── Version detection ──
    const existingFile = await findFileByName(req.user.id, safeOriginalName);

    if (existingFile) {
      // ── New version of existing file ──
      const newVersionNumber = existingFile.latest_version + 1;
      const storagePath = `${req.user.id}/${safeOriginalName}/v${newVersionNumber}-${crypto.randomUUID()}.enc`;

      console.log("[FileUp Upload] Existing file detected, creating version", newVersionNumber, "at:", storagePath);

      await uploadEncryptedObject(storagePath, encryptedBuffer);

      const version = await insertFileVersion({
        fileId: existingFile.id,
        versionNumber: newVersionNumber,
        storagePath,
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
        ivB64: metadata.ivB64,
        authTagB64: metadata.authTagB64,
        algorithm: metadata.algorithm,
        keyDerivation,
        checksumHash,
      });

      // Update parent file to point to the new latest version
      await updateFileLatestVersion(existingFile.id, req.user.id, {
        versionNumber: newVersionNumber,
        storagePath,
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
        ivB64: metadata.ivB64,
        authTagB64: metadata.authTagB64,
        algorithm: metadata.algorithm,
        keyDerivation,
      });

      console.log("[FileUp Upload] Version", newVersionNumber, "created for file:", existingFile.id);

      return res.status(201).json({
        file: {
          id: existingFile.id,
          original_name: safeOriginalName,
          mime_type: req.file.mimetype,
          size_bytes: req.file.size,
          created_at: existingFile.created_at,
          latest_version: newVersionNumber,
          version_id: version.id,
          is_new_version: true,
        }
      });
    }

    // ── Brand new file — version 1 ──
    const storagePath = `${req.user.id}/${safeOriginalName}/v1-${crypto.randomUUID()}.enc`;

    console.log("[FileUp Upload] New file, storage path:", storagePath);

    await uploadEncryptedObject(storagePath, encryptedBuffer);

    const createdFile = await insertEncryptedFileMetadata({
      userId: req.user.id,
      originalName: safeOriginalName,
      storagePath,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      ivB64: metadata.ivB64,
      authTagB64: metadata.authTagB64,
      algorithm: metadata.algorithm,
      keyDerivation
    });

    // Also create the version 1 record
    const version = await insertFileVersion({
      fileId: createdFile.id,
      versionNumber: 1,
      storagePath,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      ivB64: metadata.ivB64,
      authTagB64: metadata.authTagB64,
      algorithm: metadata.algorithm,
      keyDerivation,
      checksumHash,
    });

    console.log("[FileUp Upload] Success — file id:", createdFile.id, "version:", version.id);

    return res.status(201).json({
      file: {
        id: createdFile.id,
        original_name: createdFile.original_name,
        mime_type: createdFile.mime_type,
        size_bytes: createdFile.size_bytes,
        created_at: createdFile.created_at,
        latest_version: 1,
        is_new_version: false,
      }
    });
  } catch (error) {
    console.error("[FileUp Upload] Error:", error.message);
    return next(error);
  }
});

router.get("/:fileId/download", async (req, res, next) => {
  try {
    const fileMetadata = await getFileMetadataById(req.params.fileId, req.user.id);

    // Ownership check: query already filters by user_id, so missing row means forbidden or not found.
    if (!fileMetadata) {
      return res.status(404).json({ error: "File not found." });
    }

    const encryptedBuffer = await downloadEncryptedObject(fileMetadata.storage_path);

    const keyDerivation = fileMetadata.key_salt_b64
      ? {
          saltB64: fileMetadata.key_salt_b64,
          iterations: fileMetadata.key_iterations,
          digest: fileMetadata.key_digest
        }
      : null;

    const filePassword = req.headers["x-file-password"]
      ? String(req.headers["x-file-password"])
      : undefined;

    const decryptionKey = resolveFileDecryptionKey({
      userId: req.user.id,
      filePassword,
      keyDerivation
    });

    const plainBuffer = decryptBuffer(encryptedBuffer, decryptionKey, {
      ivB64: fileMetadata.iv_b64,
      authTagB64: fileMetadata.auth_tag_b64,
      algorithm: fileMetadata.algorithm
    });

    res.setHeader("Content-Type", fileMetadata.mime_type || "application/octet-stream");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${encodeURIComponent(fileMetadata.original_name)}"`
    );
    res.setHeader("X-Content-Type-Options", "nosniff");

    return res.send(plainBuffer);
  } catch (error) {
    if (error instanceof DecryptionAuthError) {
      return res.status(400).json({
        error:
          "Decryption failed. File may be tampered with or password/authentication data is invalid."
      });
    }

    return next(error);
  }
});

router.delete("/:fileId", async (req, res, next) => {
  try {
    const fileMetadata = await getFileMetadataById(req.params.fileId, req.user.id);

    if (!fileMetadata) {
      return res.status(404).json({ error: "File not found." });
    }

    // Delete all version blobs from storage
    const versionPaths = await listVersionStoragePaths(req.params.fileId);
    for (const vPath of versionPaths) {
      try {
        await deleteEncryptedObject(vPath);
      } catch (e) {
        console.warn("[FileUp Delete] Could not remove version blob:", vPath, e.message);
      }
    }

    // Also try to delete the main storage_path (may overlap with a version)
    try {
      await deleteEncryptedObject(fileMetadata.storage_path);
    } catch (_) { /* ignore if already removed */ }

    // Delete file record (cascade will remove file_versions rows)
    await deleteFileMetadata(req.params.fileId, req.user.id);

    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

// ── Version History ──────────────────────────────────────────────

/**
 * GET /api/files/:fileId/versions — list all versions of a file.
 */
router.get("/:fileId/versions", async (req, res, next) => {
  try {
    const result = await listFileVersions(req.params.fileId, req.user.id);

    if (!result) {
      return res.status(404).json({ error: "File not found." });
    }

    return res.json({
      file_id: result.file.id,
      file_name: result.file.original_name,
      latest_version: result.file.latest_version,
      versions: result.versions.map(v => ({
        id: v.id,
        version_number: v.version_number,
        size_bytes: v.size_bytes,
        mime_type: v.mime_type,
        upload_date: v.upload_date,
        checksum_hash: v.checksum_hash,
      })),
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * GET /api/files/:fileId/versions/:versionId/download — download a specific version.
 */
router.get("/:fileId/versions/:versionId/download", async (req, res, next) => {
  try {
    const result = await getFileVersionById(req.params.versionId, req.params.fileId, req.user.id);

    if (!result) {
      return res.status(404).json({ error: "Version not found." });
    }

    const { file, version } = result;

    const encryptedBuffer = await downloadEncryptedObject(version.storage_path);

    const keyDerivation = version.key_salt_b64
      ? {
          saltB64: version.key_salt_b64,
          iterations: version.key_iterations,
          digest: version.key_digest,
        }
      : null;

    const filePassword = req.headers["x-file-password"]
      ? String(req.headers["x-file-password"])
      : undefined;

    const decryptionKey = resolveFileDecryptionKey({
      userId: req.user.id,
      filePassword,
      keyDerivation,
    });

    const plainBuffer = decryptBuffer(encryptedBuffer, decryptionKey, {
      ivB64: version.iv_b64,
      authTagB64: version.auth_tag_b64,
      algorithm: version.algorithm,
    });

    res.setHeader("Content-Type", version.mime_type || "application/octet-stream");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${encodeURIComponent(file.original_name)}"`
    );
    res.setHeader("X-Content-Type-Options", "nosniff");

    return res.send(plainBuffer);
  } catch (error) {
    if (error instanceof DecryptionAuthError) {
      return res.status(400).json({
        error: "Decryption failed. File may be tampered with or password/authentication data is invalid.",
      });
    }
    return next(error);
  }
});

/**
 * POST /api/files/:fileId/versions/:versionId/restore — restore a previous version as latest.
 */
router.post("/:fileId/versions/:versionId/restore", async (req, res, next) => {
  try {
    const result = await getFileVersionById(req.params.versionId, req.params.fileId, req.user.id);

    if (!result) {
      return res.status(404).json({ error: "Version not found." });
    }

    const { file, version } = result;

    // Create a new version entry that copies the restored version's data
    const newVersionNumber = file.latest_version + 1;
    const restoredStoragePath = version.storage_path; // points to same encrypted blob

    // Copy the blob to a new path so each version has independent storage
    const encryptedBuffer = await downloadEncryptedObject(restoredStoragePath);
    const newStoragePath = `${req.user.id}/${file.original_name}/v${newVersionNumber}-${crypto.randomUUID()}.enc`;
    await uploadEncryptedObject(newStoragePath, encryptedBuffer);

    const newVersion = await insertFileVersion({
      fileId: file.id,
      versionNumber: newVersionNumber,
      storagePath: newStoragePath,
      mimeType: version.mime_type,
      sizeBytes: version.size_bytes,
      ivB64: version.iv_b64,
      authTagB64: version.auth_tag_b64,
      algorithm: version.algorithm,
      keyDerivation: version.key_salt_b64
        ? { saltB64: version.key_salt_b64, iterations: version.key_iterations, digest: version.key_digest }
        : null,
      checksumHash: version.checksum_hash,
    });

    // Update parent file to point to restored version
    await updateFileLatestVersion(file.id, req.user.id, {
      versionNumber: newVersionNumber,
      storagePath: newStoragePath,
      mimeType: version.mime_type,
      sizeBytes: version.size_bytes,
      ivB64: version.iv_b64,
      authTagB64: version.auth_tag_b64,
      algorithm: version.algorithm,
      keyDerivation: version.key_salt_b64
        ? { saltB64: version.key_salt_b64, iterations: version.key_iterations, digest: version.key_digest }
        : null,
    });

    console.log("[FileUp Restore] Version", version.version_number, "restored as v" + newVersionNumber, "for file:", file.id);

    return res.json({
      success: true,
      new_version: newVersionNumber,
      version_id: newVersion.id,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
