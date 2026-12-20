// Bespoke Vista Career Coach API (Cloudflare Worker).
//
// Keeps the Claude API key off the public website. Stateless: nothing a visitor
// sends is stored here. Each request is processed and the result returned.
//
// Routes (all POST, JSON in and out, except /api/health):
//   GET  /api/health     -> { ok: true }
//   POST /api/profile    -> career profile from uploaded CV / LinkedIn PDF, links and notes
//   POST /api/challenge  -> coach's reflection and challenge questions
//   POST /api/report     -> alignment report and career options
//   POST /api/cv         -> tailored CV for a chosen career option

import Anthropic from "@anthropic-ai/sdk";
import { betaJSONSchemaOutputFormat } from "@anthropic-ai/sdk/helpers/beta/json-schema";
import { PROFILE_SCHEMA, CHALLENGE_SCHEMA, REPORT_SCHEMA, CV_SCHEMA } from "./schemas.js";
import { PROFILE_SYSTEM, CHALLENGE_SYSTEM, REPORT_SYSTEM, CV_SYSTEM } from "./prompts.js";

const MODEL = "claude-opus-5-5";
// Server-side fallback: if the model declines for policy reasons, the API retries on its default
// fallback model within the same call.
const BETAS = ["server-side-fallback-2026-07-01"];

const LIMITS = {
  bodyBytes: 14 * 1024 * 1024, // three PDFs of about 3 MB each once base64-encoded, plus text
  files: 3,
  fileChars: 6 * 1024 * 1024,
  textChars: 30000,
  urls: 3,
  jsonChars: 60000,
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ---------------------------------------------------------------- HTTP plumbing
function allowedOrigin(request, env) {
  const origin = request.headers.get("Origin") || "";
  const list = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return list.includes(origin) ? origin : "";
}

function corsHeaders(origin) {
  const h = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (origin) h["Access-Control-Allow-Origin"] = origin;
  return h;
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...corsHeaders(origin) },
  });
}

async function readBody(request) {
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > LIMITS.bodyBytes) throw new HttpError(413, "That upload is too large. Please use files under 3 MB each.");
  const text = await request.text();
  if (text.length > LIMITS.bodyBytes) throw new HttpError(413, "That upload is too large. Please use files under 3 MB each.");
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "The request could not be read.");
  }
}

function cap(value, max, what) {
  const s = typeof value === "string" ? value : JSON.stringify(value ?? "");
  if (s.length > max) throw new HttpError(413, `The ${what} is too long.`);
  return s;
}

// ---------------------------------------------------------------- Claude calls
function client(env) {
  if (!env.ANTHROPIC_API_KEY) throw new HttpError(500, "The Career Coach is not configured yet.");
  return new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
}

async function structured(env, { system, content, schema, effort, maxTokens = 16000 }) {
  let response;
  try {
    response = await client(env).beta.messages.parse({
      model: MODEL,
      max_tokens: maxTokens,
      betas: BETAS,
      fallbacks: "default",
      system,
      output_config: { effort, format: betaJSONSchemaOutputFormat(schema) },
      messages: [{ role: "user", content }],
    });
  } catch (err) {
    throw apiError(err);
  }
  if (response.stop_reason === "refusal") {
    throw new HttpError(422, "The coach couldn't process this content. Please review what you shared and try again.");
  }
  if (response.stop_reason === "max_tokens" || !response.parsed_output) {
    throw new HttpError(502, "The coach's answer was incomplete. Please try again.");
  }
  return response.parsed_output;
}

function apiError(err) {
  console.error("Claude API error", err?.status, err?.message);
  if (err instanceof Anthropic.RateLimitError) return new HttpError(503, "The coach is very busy right now. Please try again in a minute.");
  if (err instanceof Anthropic.BadRequestError) return new HttpError(400, "One of your files or answers couldn't be processed. Try a different file format or shorter text.");
  if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) return new HttpError(500, "The Career Coach is not configured correctly.");
  if (err instanceof Anthropic.APIError) return new HttpError(502, "The coach is unavailable right now. Please try again shortly.");
  return new HttpError(502, "The coach couldn't be reached. Please try again shortly.");
}

// Reads public web pages (portfolio, personal site, company bio) with Claude's web fetch tool.
// LinkedIn and similar sites block automated reading, so those are skipped with a note.
const BLOCKED_HOSTS = ["linkedin.com", "facebook.com", "instagram.com", "x.com", "twitter.com"];

async function readLinks(env, urls) {
  const notes = [];
  const fetchable = [];
  for (const raw of urls) {
    let u;
    try {
      u = new URL(raw);
    } catch {
      notes.push(`Link not read (not a valid web address): ${raw}`);
      continue;
    }
    if (!/^https?:$/.test(u.protocol)) {
      notes.push(`Link not read (only web pages can be read): ${raw}`);
      continue;
    }
    const host = u.hostname.replace(/^www\./, "");
    if (BLOCKED_HOSTS.some((b) => host === b || host.endsWith("." + b))) {
      notes.push(`Link not read: ${host} doesn't allow automated reading. Use "Save to PDF" on the profile and upload the file instead.`);
      continue;
    }
    fetchable.push(u.toString());
  }
  if (!fetchable.length) return { text: "", notes };

  const messages = [{
    role: "user",
    content: `Fetch each of these web pages and write out, as plain text, everything they say about the person's work, skills, experience, services, projects, achievements and interests. Ignore navigation, cookie notices and anything unrelated to the person. If a page can't be fetched, say so in one line.\n\n${fetchable.join("\n")}`,
  }];
  const anthropic = client(env);
  let text = "";
  try {
    for (let i = 0; i < 4; i++) {
      const response = await anthropic.beta.messages.create({
        model: MODEL,
        max_tokens: 8000,
        betas: BETAS,
        fallbacks: "default",
        output_config: { effort: "low" },
        tools: [{ type: "web_fetch_20260318", name: "web_fetch", max_uses: LIMITS.urls }],
        messages,
      });
      for (const block of response.content) if (block.type === "text") text += block.text;
      if (response.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: response.content });
    }
  } catch (err) {
    console.error("Link reading failed", err?.status, err?.message);
    notes.push("Your links couldn't be read this time. The rest of your information was used.");
  }
  return { text, notes };
}

// ---------------------------------------------------------------- Route handlers
async function handleProfile(env, body) {
  const files = Array.isArray(body.files) ? body.files.slice(0, LIMITS.files) : [];
  const urls = Array.isArray(body.urls) ? body.urls.filter((u) => typeof u === "string" && u.trim()).slice(0, LIMITS.urls) : [];
  const notes = typeof body.text === "string" ? body.text.slice(0, LIMITS.textChars) : "";
  if (!files.length && !urls.length && !notes.trim()) throw new HttpError(400, "Please add a file, a link or some text about your experience.");

  const content = [];
  const labels = [];
  for (const f of files) {
    const name = String(f.name || "document").slice(0, 120);
    if (typeof f.data !== "string" || f.data.length > LIMITS.fileChars) throw new HttpError(413, `${name} is too large.`);
    if (f.kind === "pdf") {
      content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: f.data }, title: name });
      labels.push(`PDF: ${name}`);
    } else if (f.kind === "text") {
      content.push({ type: "document", source: { type: "text", media_type: "text/plain", data: f.data.slice(0, 200000) }, title: name });
      labels.push(`Document: ${name}`);
    }
  }

  const links = await readLinks(env, urls);
  if (!content.length && !links.text && !notes.trim()) {
    throw new HttpError(400, links.notes.join(" ") || "Please add a file, a link or some text about your experience.");
  }
  if (links.text) {
    content.push({ type: "document", source: { type: "text", media_type: "text/plain", data: links.text.slice(0, 100000) }, title: "Text from the person's web links" });
    labels.push("Web links");
  }
  if (notes.trim()) labels.push("Their own notes");

  content.push({
    type: "text",
    text: `Sources provided: ${labels.join("; ") || "none"}.\n${links.notes.length ? "Link notes: " + links.notes.join(" ") + "\n" : ""}${notes.trim() ? `\nThe person's own notes about their experience:\n<notes>\n${notes}\n</notes>\n` : ""}\nBuild their career profile.`,
  });

  const profile = await structured(env, { system: PROFILE_SYSTEM, content, schema: PROFILE_SCHEMA, effort: "low" });
  profile.source_notes = [...links.notes, ...(profile.source_notes || [])];
  return profile;
}

function formatAnswers(answers) {
  if (!Array.isArray(answers)) return "";
  return answers
    .filter((a) => a && a.answer)
    .map((a) => `[${String(a.section || "").slice(0, 60)}] ${String(a.question || "").slice(0, 300)}\n${String(a.answer).slice(0, 3000)}`)
    .join("\n\n");
}

function context(body) {
  const profile = cap(body.profile || {}, LIMITS.jsonChars, "profile");
  const answers = formatAnswers(body.answers);
  cap(answers, LIMITS.jsonChars, "set of answers");
  return `<profile>\n${profile}\n</profile>\n\n<questionnaire>\n${answers || "(not answered)"}\n</questionnaire>`;
}

async function handleChallenge(env, body) {
  return structured(env, {
    system: CHALLENGE_SYSTEM,
    content: `${context(body)}\n\nWrite your reflection and challenge questions.`,
    schema: CHALLENGE_SCHEMA,
    effort: "medium",
  });
}

function challengeText(ch) {
  if (!ch || !Array.isArray(ch.questions)) return "";
  const qa = ch.questions
    .map((q) => `Q: ${String(q.question || "").slice(0, 500)}\nA: ${String(q.answer || "(skipped)").slice(0, 3000)}`)
    .join("\n\n");
  return `<coach_challenge>\nCoach's reflection: ${String(ch.reflection || "").slice(0, 2000)}\n\n${qa}\n</coach_challenge>`;
}

async function handleReport(env, body) {
  const ch = challengeText(body.challenge);
  cap(ch, LIMITS.jsonChars, "set of answers");
  return structured(env, {
    system: REPORT_SYSTEM,
    content: `${context(body)}\n\n${ch}\n\nWrite their alignment report and career options.`,
    schema: REPORT_SCHEMA,
    effort: "high",
    maxTokens: 20000,
  });
}

async function handleCv(env, body) {
  const path = cap(body.path || {}, 8000, "career option");
  const extra = typeof body.notes === "string" ? body.notes.slice(0, 8000) : "";
  return structured(env, {
    system: CV_SYSTEM,
    content: `${context(body)}\n\n<target_path>\n${path}\n</target_path>\n${extra ? `\n<extra_instructions>\n${extra}\n</extra_instructions>\n` : ""}\nWrite their tailored CV for this path.`,
    schema: CV_SCHEMA,
    effort: "medium",
  });
}

const ROUTES = {
  "/api/profile": handleProfile,
  "/api/challenge": handleChallenge,
  "/api/report": handleReport,
  "/api/cv": handleCv,
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = allowedOrigin(request, env);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(origin) });
    if (url.pathname === "/api/health") return json({ ok: true, configured: Boolean(env.ANTHROPIC_API_KEY) }, 200, origin);

    const handler = ROUTES[url.pathname];
    if (!handler) return json({ error: "Not found." }, 404, origin);
    if (request.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
    // Browsers always send Origin on cross-site POSTs; only the listed websites may use the API.
    if (!origin) return json({ error: "This website isn't allowed to use the Career Coach." }, 403, origin);

    if (env.RATE_LIMITER) {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const { success } = await env.RATE_LIMITER.limit({ key: ip });
      if (!success) return json({ error: "Too many requests. Please wait a minute and try again." }, 429, origin);
    }

    try {
      const body = await readBody(request);
      const result = await handler(env, body);
      return json(result, 200, origin);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, err.status, origin);
      console.error("Unexpected error", err);
      return json({ error: "Something went wrong. Please try again." }, 500, origin);
    }
  },
};
