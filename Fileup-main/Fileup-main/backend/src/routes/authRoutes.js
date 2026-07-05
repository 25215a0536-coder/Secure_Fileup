import express from "express";
import bcrypt from "bcryptjs";
import { authRateLimiter } from "../middleware/rateLimiters.js";
import { createUser, findUserByEmail } from "../services/supabaseService.js";
import { signAccessToken } from "../middleware/authMiddleware.js";

const router = express.Router();

function normalizeEmail(raw) {
  return String(raw || "").trim().toLowerCase();
}

function validatePassword(password) {
  return typeof password === "string" && password.length >= 8;
}

router.post("/register", authRateLimiter, async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = req.body.password;

    if (!email || !validatePassword(password)) {
      return res.status(400).json({ error: "Provide valid email and password (min 8 chars)." });
    }

    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      return res.status(409).json({ error: "User already exists." });
    }

    // Best practice: never store plain passwords, only slow-hashed values.
    const passwordHash = await bcrypt.hash(password, 12);
    const createdUser = await createUser({ email, passwordHash });
    const token = signAccessToken(createdUser);

    return res.status(201).json({
      token,
      user: {
        id: createdUser.id,
        email: createdUser.email
      }
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/login", authRateLimiter, async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials." });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials." });
    }

    const token = signAccessToken(user);

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email
      }
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
