import crypto from "crypto";
import { env } from "../config/env.js";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH_BYTES = 12;
const AUTH_TAG_BYTES = 16;
const KEY_LENGTH_BYTES = 32;

function decodeMasterKey(rawValue) {
  // Best practice: allow secure keys stored in either hex or base64, but enforce exact 32-byte length.
  const trimmed = String(rawValue || "").trim();
  if (!trimmed) {
    throw new Error("MASTER_ENCRYPTION_KEY is required and must decode to 32 bytes.");
  }

  const looksHex = /^[0-9a-fA-F]+$/.test(trimmed) && trimmed.length % 2 === 0;

  const keyBuffer = looksHex ? Buffer.from(trimmed, "hex") : Buffer.from(trimmed, "base64");

  if (keyBuffer.length !== KEY_LENGTH_BYTES) {
    throw new Error("MASTER_ENCRYPTION_KEY must decode to exactly 32 bytes for AES-256-GCM.");
  }

  return keyBuffer;
}

const masterKey = decodeMasterKey(env.masterEncryptionKey);

export class DecryptionAuthError extends Error {
  constructor(message = "Ciphertext authentication failed.") {
    super(message);
    this.name = "DecryptionAuthError";
  }
}

export function generateRandomEncryptionKey() {
  // Utility exposed for security operations/testing; key is never persisted in code.
  return crypto.randomBytes(KEY_LENGTH_BYTES);
}

export function deriveUserKeyFromPassword({ password, salt, iterations = env.pbkdf2Iterations }) {
  // PBKDF2 hardens password-based keys against brute force using high iteration count.
  return crypto.pbkdf2Sync(password, salt, iterations, KEY_LENGTH_BYTES, "sha256");
}

export function resolveFileEncryptionKey({ userId, filePassword }) {
  // Default flow uses master key from environment. Optional password flow adds per-file derivation.
  if (!filePassword) {
    return {
      key: masterKey,
      keyDerivation: null
    };
  }

  const salt = crypto.randomBytes(16);
  const derivedKey = deriveUserKeyFromPassword({
    password: filePassword,
    salt: Buffer.concat([Buffer.from(userId), salt])
  });

  // Combine derived key with master key so server-held master secret remains required.
  const combinedKey = crypto.createHmac("sha256", masterKey).update(derivedKey).digest();

  return {
    key: combinedKey,
    keyDerivation: {
      saltB64: salt.toString("base64"),
      iterations: env.pbkdf2Iterations,
      digest: "sha256"
    }
  };
}

export function resolveFileDecryptionKey({ userId, filePassword, keyDerivation }) {
  if (!keyDerivation) {
    return masterKey;
  }

  if (!filePassword) {
    throw new DecryptionAuthError("File password required for this encrypted object.");
  }

  const salt = Buffer.from(keyDerivation.saltB64, "base64");

  // Defensive checks prevent weak/invalid PBKDF2 params from metadata tampering.
  if (!Number.isInteger(keyDerivation.iterations) || keyDerivation.iterations < 100000) {
    throw new DecryptionAuthError("Invalid key derivation metadata detected.");
  }

  if ((keyDerivation.digest || "").toLowerCase() !== "sha256") {
    throw new DecryptionAuthError("Unsupported key derivation digest.");
  }

  const derivedKey = deriveUserKeyFromPassword({
    password: filePassword,
    salt: Buffer.concat([Buffer.from(userId), salt]),
    iterations: keyDerivation.iterations
  });

  return crypto.createHmac("sha256", masterKey).update(derivedKey).digest();
}

export function encryptBuffer(plainBuffer, encryptionKey) {
  // Best practice: generate a fresh random IV for every encryption operation.
  const iv = crypto.randomBytes(IV_LENGTH_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, encryptionKey, iv);

  const encryptedBuffer = Buffer.concat([cipher.update(plainBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    encryptedBuffer,
    metadata: {
      algorithm: ALGORITHM,
      ivB64: iv.toString("base64"),
      authTagB64: authTag.toString("base64")
    }
  };
}

export function decryptBuffer(encryptedBuffer, encryptionKey, { ivB64, authTagB64, algorithm }) {
  try {
    if ((algorithm || ALGORITHM).toLowerCase() !== ALGORITHM) {
      throw new DecryptionAuthError("Unsupported encryption algorithm.");
    }

    const iv = Buffer.from(ivB64, "base64");
    const authTag = Buffer.from(authTagB64, "base64");

    if (iv.length !== IV_LENGTH_BYTES || authTag.length !== AUTH_TAG_BYTES) {
      throw new DecryptionAuthError("Invalid encryption metadata detected.");
    }

    const decipher = crypto.createDecipheriv(algorithm || ALGORITHM, encryptionKey, iv);
    decipher.setAuthTag(authTag);

    // If ciphertext is tampered with, final() throws and decryption is rejected.
    return Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);
  } catch (error) {
    if (error instanceof DecryptionAuthError) {
      throw error;
    }

    throw new DecryptionAuthError("Decryption rejected due to authentication tag verification failure.");
  }
}
