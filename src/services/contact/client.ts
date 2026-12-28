import type { ContactValues } from "./validation";

export type SendResult = "sent" | "rate_limited" | "failed";

const TIMEOUT_MS = 15_000;

/** Posts to /api/contact, or to any form service that accepts JSON (e.g. Formspree). */
export async function sendContactMessage(
  endpoint: string,
  values: ContactValues,
): Promise<SendResult> {
  try {
    const res = await fetch(endpoint.trim(), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name: values.name.trim(),
        email: values.email.trim(),
        message: values.message.trim(),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.ok) return "sent";
    return res.status === 429 ? "rate_limited" : "failed";
  } catch {
    return "failed";
  }
}
