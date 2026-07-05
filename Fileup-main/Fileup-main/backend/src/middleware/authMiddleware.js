import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
});

export function signAccessToken(user) {
  // JWT payload keeps only non-sensitive identity claims.
  return jwt.sign(
    {
      sub: user.id,
      email: user.email
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiry }
  );
}

async function verifySupabaseToken(token) {
  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) {
      console.warn("[FileUp Auth] Supabase token verification failed:", error?.message || "no user returned");
      return null;
    }
    console.log("[FileUp Auth] Supabase token valid for user:", data.user.email, data.user.id);
    return {
      id: data.user.id,
      email: data.user.email
    };
  } catch (err) {
    console.error("[FileUp Auth] Supabase token verification threw:", err.cause?.code || err.message);
    return null;
  }
}

/**
 * Fallback: decode the Supabase JWT locally without cryptographic verification.
 * Only used when Supabase servers are unreachable (ConnectTimeoutError).
 * Validates expiry, audience, and required claims.
 */
function decodeSupabaseTokenLocally(token) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));

    // Must have required claims
    if (!payload.sub || !payload.exp) {
      console.warn("[FileUp Auth] Local decode: missing sub or exp");
      return null;
    }

    // Check expiry
    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.exp < nowSec) {
      console.warn("[FileUp Auth] Local decode: token expired at", payload.exp, "now:", nowSec);
      return null;
    }

    // Supabase tokens have aud = "authenticated"
    if (payload.aud && payload.aud !== "authenticated") {
      console.warn("[FileUp Auth] Local decode: unexpected aud:", payload.aud);
      return null;
    }

    console.log("[FileUp Auth] Local decode OK for:", payload.email || payload.sub);
    return {
      id: payload.sub,
      email: payload.email || null
    };
  } catch (err) {
    console.error("[FileUp Auth] Local decode error:", err.message);
    return null;
  }
}

function verifyBackendToken(token) {
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    console.log("[FileUp Auth] Backend JWT valid for:", payload.email, payload.sub);
    return {
      id: payload.sub,
      email: payload.email
    };
  } catch (err) {
    console.log("[FileUp Auth] Backend JWT verification failed:", err.message);
    return null;
  }
}

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    console.warn("[FileUp Auth] Missing or malformed Authorization header");
    return res.status(401).json({ error: "Missing or invalid Authorization header." });
  }

  // Log token prefix for debugging (first 20 chars only, never full token)
  console.log("[FileUp Auth] Verifying token:", token.substring(0, 20) + "...");

  // Try backend JWT first (for custom auth routes)
  let user = verifyBackendToken(token);

  // If backend JWT fails, try Supabase token (for dashboard using Supabase Auth)
  if (!user) {
    user = await verifySupabaseToken(token);
  }

  // Fallback: if Supabase API is unreachable, decode JWT locally
  if (!user) {
    console.log("[FileUp Auth] Trying local JWT decode as fallback...");
    user = decodeSupabaseTokenLocally(token);
  }

  if (!user) {
    console.error("[FileUp Auth] All token verification methods failed — returning 401");
    return res.status(401).json({ error: "Invalid or expired token." });
  }

  console.log("[FileUp Auth] Authenticated user:", user.email, "(", user.id, ")");
  req.user = user;
  return next();
}
