export interface OutgoingMessage {
  replyName: string;
  replyEmail: string;
  subject: string;
  text: string;
}

/** Resolves on success, throws on any delivery failure. */
export type Mailer = (message: OutgoingMessage) => Promise<void>;

type Env = Record<string, string | undefined>;

/** Gmail over SMTP with an app password. Needs a host that allows outgoing SMTP. */
function gmailMailer(user: string, pass: string, to: string): Mailer {
  return async ({ replyName, replyEmail, subject, text }) => {
    // Loaded only when used, so edge builds that never use Gmail are unaffected.
    const nodemailer = await import("nodemailer");
    const transport = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass },
      connectionTimeout: 10_000,
      socketTimeout: 15_000,
    });
    await transport.sendMail({
      from: { name: "Portfolio contact form", address: user },
      to,
      // Object form: nodemailer does the header escaping.
      replyTo: { name: replyName, address: replyEmail },
      subject,
      text,
    });
  };
}

/** Resend's HTTPS API, which works on any host including edge runtimes. */
function resendMailer(apiKey: string, to: string, from: string, url: string): Mailer {
  return async ({ replyEmail, subject, text }) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to: [to], reply_to: replyEmail, subject, text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`email provider answered ${res.status}`);
  };
}

/** Picks a provider from server-side variables. Gmail wins if both are set. */
export function mailerFromEnv(env: Env): Mailer | null {
  const gmailUser = env["GMAIL_USER"];
  const gmailPass = env["GMAIL_APP_PASSWORD"]?.replace(/\s+/g, "");
  if (gmailUser && gmailPass) {
    return gmailMailer(gmailUser, gmailPass, env["CONTACT_TO"] || gmailUser);
  }

  const apiKey = env["RESEND_API_KEY"];
  const to = env["CONTACT_TO"];
  if (!apiKey || !to) return null;
  return resendMailer(
    apiKey,
    to,
    env["CONTACT_FROM"] || "Portfolio <onboarding@resend.dev>",
    env["RESEND_API_URL"] || "https://api.resend.com/emails",
  );
}
