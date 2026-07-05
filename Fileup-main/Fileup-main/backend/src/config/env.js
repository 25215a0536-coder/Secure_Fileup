import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..", "..");

dotenv.config({ path: path.resolve(rootDir, ".env") });

function parseDotEnvFallback() {
  const envPath = path.resolve(rootDir, ".env");

  if (!fs.existsSync(envPath)) {
    return {};
  }

  const content = fs.readFileSync(envPath, "utf-8");
  const lines = content.split(/\r?\n/);
  const parsed = {};

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) {
      continue;
    }

    const eqIndex = trimmed.indexOf("=");
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();

    if (key) {
      parsed[key] = value;
    }
  }

  return parsed;
}

const fallbackEnv = parseDotEnvFallback();

function getEnv(key, defaultValue = "") {
  const value = process.env[key] ?? fallbackEnv[key] ?? defaultValue;
  return String(value).trim();
}

function getRequiredEnv(key) {
  const value = getEnv(key);
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const env = {
  rootDir,
  port: parsePositiveInt(getEnv("PORT", 3000), 3000),
  supabaseUrl: getRequiredEnv("SUPABASE_URL"),
  supabaseAnonKey: getEnv("SUPABASE_ANON_KEY"),
  supabaseServiceRoleKey:
    getEnv("SUPABASE_SERVICE_ROLE_KEY") ||
    getEnv("SUPABASE_SERVICE_KEY") ||
    getEnv("SUPABASE_KEY"),
  jwtSecret: getRequiredEnv("JWT_SECRET"),
  jwtExpiry: getEnv("JWT_EXPIRY", "7d"),
  masterEncryptionKey: getRequiredEnv("MASTER_ENCRYPTION_KEY"),
  encryptedBucket: getEnv("SUPABASE_ENCRYPTED_BUCKET", "user-files-encrypted"),
  maxFileSizeBytes: parsePositiveInt(getEnv("MAX_FILE_SIZE_BYTES", 20 * 1024 * 1024), 20 * 1024 * 1024),
  pbkdf2Iterations: parsePositiveInt(getEnv("PBKDF2_ITERATIONS", 150000), 150000)
};

if (!env.supabaseAnonKey) {
  throw new Error("Missing SUPABASE_ANON_KEY for frontend runtime config.");
}

if (!env.supabaseServiceRoleKey) {
  throw new Error(
    "Missing SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SERVICE_KEY / SUPABASE_KEY) for backend admin operations."
  );
}

if (env.pbkdf2Iterations < 100000) {
  throw new Error("PBKDF2_ITERATIONS must be at least 100000 for secure key derivation.");
}
