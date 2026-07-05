import dns from "dns";
import { Agent, setGlobalDispatcher } from "undici";
import express from "express";
import helmet from "helmet";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { env } from "./src/config/env.js";

// Fix: ISP DNS in some Indian networks returns stale/broken IPs for Supabase.
// Override the global fetch dispatcher to use Google DNS for supabase.co domains.
const resolver = new dns.Resolver();
resolver.setServers(["8.8.8.8", "1.1.1.1", "8.8.4.4"]);

const agent = new Agent({
  connect: {
    lookup(hostname, options, callback) {
      if (hostname && hostname.includes("supabase.co")) {
        resolver.resolve4(hostname, (err, addresses) => {
          if (err || !addresses?.length) {
            // Fallback to system DNS
            return dns.lookup(hostname, options, callback);
          }
          callback(null, addresses.map(addr => ({ address: addr, family: 4 })));
        });
      } else {
        dns.lookup(hostname, options, callback);
      }
    }
  }
});
setGlobalDispatcher(agent);
console.log("[FileUp] DNS override active — using Google/Cloudflare DNS for Supabase");
import { apiRateLimiter } from "./src/middleware/rateLimiters.js";
import authRoutes from "./src/routes/authRoutes.js";
import fileRoutes from "./src/routes/fileRoutes.js";
import { errorHandler, notFoundHandler } from "./src/middleware/errorHandler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const app = express();
const port = env.port;
const dashboardDistDir = path.join(rootDir, "frontend", "fileup-dashboard", "dist");

// Security headers help mitigate common web attacks.
app.use(
  helmet({
    crossOriginResourcePolicy: false,
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          "'unsafe-eval'",
          "https://cdn.tailwindcss.com",
          "https://cdnjs.cloudflare.com",
          "https://esm.sh"
        ],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        connectSrc: ["'self'", "https://*.supabase.co", "wss://*.supabase.co", "https://esm.sh"],
        frameSrc: ["'self'", "https://accounts.google.com", "https://*.supabase.co"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'", "https://*.supabase.co", "https://accounts.google.com"]
      }
    }
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(apiRateLimiter);

app.use("/assets", express.static(path.join(rootDir, "assets")));
app.use("/frontend", express.static(path.join(rootDir, "frontend")));

// Secure backend API modules.
app.use("/api/auth", authRoutes);
app.use("/api/files", fileRoutes);

app.get("/landing", (_req, res) => {
  res.sendFile(path.join(rootDir, "frontend", "landing page", "index.html"));
});

app.get("/login", (_req, res) => {
  res.redirect("/frontend/login_page/index.html");
});

if (fs.existsSync(dashboardDistDir)) {
  app.use("/dashboard", express.static(dashboardDistDir));

  app.get("/dashboard/*", (_req, res) => {
    res.sendFile(path.join(dashboardDistDir, "index.html"));
  });
}

app.get("/api/config", (_req, res) => {
  const supabaseUrl = env.supabaseUrl;
  const supabaseAnonKey = env.supabaseAnonKey;

  if (!supabaseUrl || !supabaseAnonKey) {
    return res.status(500).json({
      error: "Missing SUPABASE_URL or SUPABASE_ANON_KEY in environment."
    });
  }

  return res.json({
    SUPABASE_URL: supabaseUrl,
    SUPABASE_ANON_KEY: supabaseAnonKey
  });
});

app.get("/", (_req, res) => {
  res.redirect("/landing");
});

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(port, () => {
  console.log(`FileUp server running on http://localhost:${port}`);
});
