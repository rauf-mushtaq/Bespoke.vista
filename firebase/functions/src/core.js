// Career Coach API logic: validates requests and calls Claude. Stateless: nothing a visitor
// sends is stored. Each request is processed and the result returned.

import Anthropic from "@anthropic-ai/sdk";
import { betaJSONSchemaOutputFormat } from "@anthropic-ai/sdk/helpers/beta/json-schema";
import { PROFILE_SCHEMA, CHALLENGE_SCHEMA, REPORT_SCHEMA, CV_SCHEMA } from "./schemas.js";
import { PROFILE_SYSTEM, CHALLENGE_SYSTEM, REPORT_SYSTEM, CV_SYSTEM } from "./prompts.js";

const MODEL = "claude-opus-5-5";
// Server-side fallback: if the model declines for policy reasons, the API retries on its default
// fallback model within the same call.
const BETAS = ["server-side-fallback-2026-07-01"];

export const LIMITS = {
  bodyBytes: 14 * 1024 * 1024, // three files of up to 3 MB each once base64-encoded, plus text
  files: 3,
  fileChars: 6 * 1024 * 1024,
  textChars: 30000,
  urls: 3,
  jsonChars: 60000,
};

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function cap(value, max, what) {
  const s = typeof value === "string" ? value : JSON.stringify(value ?? "");
  if (s.length > max) throw new HttpError(413, `The ${what} is too long.`);
  return s;
}

// ---------------------------------------------------------------- Claude calls
function client(apiKey) {
  if (!apiKey) throw new HttpError(500, "The Career Coach is not configured yet.");
  return new Anthropic({ apiKey });
}

async function structured(apiKey, { system, content, schema, effort, maxTokens = 16000 }) {
  let response;
  try {
    response = await client(apiKey).beta.messages.parse({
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
  if (err instanceof HttpError) return err;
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

async function readLinks(apiKey, urls) {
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
  const anthropic = client(apiKey);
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
async function handleProfile(apiKey, body) {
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

  const links = await readLinks(apiKey, urls);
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

  const profile = await structured(apiKey, { system: PROFILE_SYSTEM, content, schema: PROFILE_SCHEMA, effort: "low" });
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

async function handleChallenge(apiKey, body) {
  return structured(apiKey, {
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

async function handleReport(apiKey, body) {
  const ch = challengeText(body.challenge);
  cap(ch, LIMITS.jsonChars, "set of answers");
  return structured(apiKey, {
    system: REPORT_SYSTEM,
    content: `${context(body)}\n\n${ch}\n\nWrite their alignment report and career options.`,
    schema: REPORT_SCHEMA,
    effort: "high",
    maxTokens: 20000,
  });
}

async function handleCv(apiKey, body) {
  const path = cap(body.path || {}, 8000, "career option");
  const extra = typeof body.notes === "string" ? body.notes.slice(0, 8000) : "";
  return structured(apiKey, {
    system: CV_SYSTEM,
    content: `${context(body)}\n\n<target_path>\n${path}\n</target_path>\n${extra ? `\n<extra_instructions>\n${extra}\n</extra_instructions>\n` : ""}\nWrite their tailored CV for this path.`,
    schema: CV_SCHEMA,
    effort: "medium",
  });
}

export const ROUTES = {
  "/api/profile": handleProfile,
  "/api/challenge": handleChallenge,
  "/api/report": handleReport,
  "/api/cv": handleCv,
};
