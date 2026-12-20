// Bespoke Vista Career Coach API on Cloud Functions for Firebase.
//
// Keeps the Claude API key off the public website. Deployed as one HTTPS function, "careerCoach",
// in London (europe-west2). Routes, relative to the function's address:
//   GET  /api/health     -> { ok: true }
//   POST /api/profile    -> career profile from uploaded CV / LinkedIn PDF, links and notes
//   POST /api/challenge  -> coach's reflection and challenge questions
//   POST /api/report     -> alignment report and career options
//   POST /api/cv         -> tailored CV for a chosen career option
// Setup: docs/CAREER-COACH.md

import { onRequest } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { ROUTES, LIMITS, HttpError } from "./src/core.js";

const ANTHROPIC_API_KEY = defineSecret("ANTHROPIC_API_KEY");

// Websites allowed to call the API (exact origins). Set in functions/.env.
function allowedOrigins() {
  return (process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
}

// Simple per-visitor limit: 20 requests a minute per IP address, per running instance.
// maxInstances below also caps how far the service (and your bill) can scale.
const RATE = { limit: 20, windowMs: 60_000 };
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < RATE.windowMs);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > RATE.windowMs) hits.delete(k);
  return recent.length > RATE.limit;
}

export const careerCoach = onRequest(
  {
    region: "europe-west2",
    timeoutSeconds: 300, // the report step can take up to about three minutes
    memory: "512MiB",
    maxInstances: 5,
    concurrency: 40,
    invoker: "public",
    secrets: [ANTHROPIC_API_KEY],
  },
  async (req, res) => {
    const origin = req.get("Origin") || "";
    const allowed = allowedOrigins().includes(origin);
    res.set("Vary", "Origin");
    res.set("Cache-Control", "no-store");
    if (allowed) {
      res.set("Access-Control-Allow-Origin", origin);
      res.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.set("Access-Control-Allow-Headers", "Content-Type");
      res.set("Access-Control-Max-Age", "86400");
    }
    if (req.method === "OPTIONS") return res.status(204).send("");

    const path = req.path.replace(/\/+$/, "");
    if (path === "/api/health") return res.json({ ok: true, configured: Boolean(ANTHROPIC_API_KEY.value()) });

    const handler = ROUTES[path];
    if (!handler) return res.status(404).json({ error: "Not found." });
    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });
    // Browsers always send Origin on cross-site POSTs; only the listed websites may use the API.
    if (!allowed) return res.status(403).json({ error: "This website isn't allowed to use the Career Coach." });
    if (rateLimited(req.ip || "unknown")) return res.status(429).json({ error: "Too many requests. Please wait a minute and try again." });

    try {
      if ((req.rawBody?.length || 0) > LIMITS.bodyBytes) throw new HttpError(413, "That upload is too large. Please use files under 3 MB each.");
      const body = req.body && typeof req.body === "object" ? req.body : null;
      if (!body) throw new HttpError(400, "The request could not be read.");
      const result = await handler(ANTHROPIC_API_KEY.value(), body);
      return res.json(result);
    } catch (err) {
      if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
      console.error("Unexpected error", err);
      return res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  },
);
