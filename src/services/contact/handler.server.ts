import { mailerFromEnv, type Mailer } from "./mailer.server";
import { createRateLimiter, type RateLimiter } from "./rate-limit";
import { validateContact, type ContactValues } from "./validation";

// Room for the longest valid message (5000 characters, up to 3 bytes each) plus name and email.
const MAX_BODY_BYTES = 20 * 1024;

export interface ContactDependencies {
  limiter: RateLimiter;
  mailer: Mailer | null;
}

const limiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 5 });

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

const fail = (status: number, error: string) => json(status, { ok: false, error });

/** Only accept posts that come from this site's own pages. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === (request.headers.get("host") ?? new URL(request.url).host);
  } catch {
    return false;
  }
}

// These headers are trustworthy only behind a proxy that sets them (Cloudflare, Vercel).
const clientKey = (request: Request) =>
  request.headers.get("cf-connecting-ip") ??
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
  "unknown";

function parseObject(raw: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(raw);
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

const text = (value: unknown) => (typeof value === "string" ? value : "");
const singleLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

/**
 * POST /api/contact  { name, email, message }. Emails the message; nothing is stored.
 * Dependencies are passed in so tests can run without a network.
 */
export async function handleContact(
  request: Request,
  deps: ContactDependencies = { limiter, mailer: mailerFromEnv(process.env) },
): Promise<Response> {
  if (!isSameOrigin(request)) return fail(403, "forbidden");
  if (deps.limiter.isLimited(clientKey(request))) return fail(429, "too_many_requests");

  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) return fail(413, "too_large");
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return fail(413, "too_large");

  const data = parseObject(raw);
  if (!data) return fail(400, "bad_json");

  // Honeypot: pretend success so bots learn nothing.
  if (data["company"]) return json(200, { ok: true });

  const values: ContactValues = {
    name: text(data["name"]),
    email: text(data["email"]),
    message: text(data["message"]),
  };
  const errors = validateContact(values);
  if (Object.keys(errors).length > 0) return json(422, { ok: false, errors });

  if (!deps.mailer) return fail(503, "not_configured");

  const name = singleLine(values.name);
  const email = values.email.trim();
  try {
    await deps.mailer({
      replyName: name,
      replyEmail: email,
      subject: `[Portfolio] Enquiry from ${name}`,
      text: `${values.message.trim()}\n\n- ${name} <${email}>`,
    });
    return json(200, { ok: true });
  } catch (error) {
    console.error("contact: send failed", error instanceof Error ? error.message : error);
    return fail(502, "send_failed");
  }
}
