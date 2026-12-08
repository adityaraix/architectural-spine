import { createFileRoute } from "@tanstack/react-router";
import { validateContact, type ContactValues } from "@/lib/contact";

/**
 * Contact form endpoint: POST /api/contact  { name, email, message }
 *
 * Emails the message to you. Nothing is stored. Two providers, chosen by which variables are set
 * (server-side only, never VITE_*, which would expose them to the browser):
 *
 *  A) Gmail (SMTP, app password). Needs a host that allows outgoing SMTP (Node, VPS, AWS),
 *     NOT Cloudflare Workers.
 *       GMAIL_USER, GMAIL_APP_PASSWORD, and optionally CONTACT_TO (default: GMAIL_USER)
 *  B) Resend (HTTPS API, works on any host including edge).
 *       RESEND_API_KEY, CONTACT_TO, optionally CONTACT_FROM
 *
 * If both are set, Gmail is used.
 */

const MAX_BODY = 8 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
// Best-effort, per server instance. On serverless hosts add the host's rate limiting too.
const hits = new Map<string, number[]>();

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

function tooMany(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 2000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

/** Only accept posts that come from this site's own pages. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === (request.headers.get("host") ?? new URL(request.url).host);
  } catch {
    return false;
  }
}

const clean = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

export const Route = createFileRoute("/api/contact")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json(403, { ok: false, error: "forbidden" });

        const ip =
          request.headers.get("cf-connecting-ip") ??
          request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
          "unknown";
        if (tooMany(ip)) return json(429, { ok: false, error: "too_many_requests" });

        const raw = await request.text();
        if (raw.length > MAX_BODY) return json(413, { ok: false, error: "too_large" });
        let data: Partial<ContactValues> & { company?: string };
        try {
          data = JSON.parse(raw);
        } catch {
          return json(400, { ok: false, error: "bad_json" });
        }

        // Honeypot: pretend success so bots learn nothing.
        if (data.company) return json(200, { ok: true });

        const values: ContactValues = {
          name: String(data.name ?? ""),
          email: String(data.email ?? ""),
          message: String(data.message ?? ""),
        };
        const errors = validateContact(values);
        if (Object.keys(errors).length > 0) return json(422, { ok: false, errors });

        const name = clean(values.name);
        const email = clean(values.email);
        const subject = `[Portfolio] Enquiry from ${name}`.slice(0, 150);
        const text = `${values.message.trim()}\n\n— ${name} <${email}>`;

        const gmailUser = process.env["GMAIL_USER"];
        const gmailPass = process.env["GMAIL_APP_PASSWORD"]?.replace(/\s+/g, "");
        if (gmailUser && gmailPass) {
          try {
            // Loaded only when used, so edge builds that never use Gmail are unaffected.
            const nodemailer = await import("nodemailer");
            const transport = nodemailer.createTransport({
              host: "smtp.gmail.com",
              port: 465,
              secure: true,
              auth: { user: gmailUser, pass: gmailPass },
              connectionTimeout: 10_000,
              socketTimeout: 15_000,
            });
            await transport.sendMail({
              from: `"Portfolio contact form" <${gmailUser}>`,
              to: process.env["CONTACT_TO"] ?? gmailUser,
              replyTo: `"${name.replace(/"/g, "")}" <${email}>`,
              subject,
              text,
            });
            return json(200, { ok: true });
          } catch (err) {
            console.error("contact: Gmail send failed", err instanceof Error ? err.message : err);
            return json(502, { ok: false, error: "send_failed" });
          }
        }

        const apiKey = process.env["RESEND_API_KEY"];
        const to = process.env["CONTACT_TO"];
        if (!apiKey || !to) return json(503, { ok: false, error: "not_configured" });
        const from = process.env["CONTACT_FROM"] ?? "Portfolio <onboarding@resend.dev>";
        const apiUrl = process.env["RESEND_API_URL"] ?? "https://api.resend.com/emails";
        try {
          const res = await fetch(apiUrl, {
            method: "POST",
            headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
            body: JSON.stringify({ from, to: [to], reply_to: email, subject, text }),
          });
          if (!res.ok) {
            console.error("contact: email provider answered", res.status);
            return json(502, { ok: false, error: "send_failed" });
          }
          return json(200, { ok: true });
        } catch (err) {
          console.error("contact: could not reach email provider", err);
          return json(502, { ok: false, error: "send_failed" });
        }
      },
    },
  },
});
