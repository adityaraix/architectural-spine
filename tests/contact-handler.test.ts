import { describe, expect, it, vi } from "vitest";
import { handleContact } from "../src/services/contact/handler.server";
import { createRateLimiter } from "../src/services/contact/rate-limit";

const valid = { name: "Ada", email: "ada@example.com", message: "I need a dashboard built." };

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://site.test/api/contact", {
    method: "POST",
    headers: { origin: "http://site.test", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function deps() {
  return {
    limiter: createRateLimiter({ windowMs: 1000, max: 5 }),
    mailer: vi.fn(async () => {}),
  };
}

describe("handleContact", () => {
  it("sends a valid message", async () => {
    const d = deps();
    const res = await handleContact(post(valid), d);
    expect(res.status).toBe(200);
    expect(d.mailer).toHaveBeenCalledWith(
      expect.objectContaining({ replyEmail: "ada@example.com", replyName: "Ada" }),
    );
  });

  it("keeps line breaks out of the subject", async () => {
    const d = deps();
    await handleContact(post({ ...valid, name: "Ada\r\nBcc: x@y.com" }), d);
    expect(d.mailer).toHaveBeenCalledWith(
      expect.objectContaining({ subject: "[Portfolio] Enquiry from Ada Bcc: x@y.com" }),
    );
  });

  it("refuses another origin", async () => {
    const res = await handleContact(post(valid, { origin: "http://evil.test" }), deps());
    expect(res.status).toBe(403);
  });

  it.each(["null", "[]", '"text"', "{oops"])("answers 400 to the body %s", async (body) => {
    expect((await handleContact(post(body), deps())).status).toBe(400);
  });

  it("ignores non-string fields instead of stringifying them", async () => {
    const res = await handleContact(post({ ...valid, name: { a: 1 } }), deps());
    expect(res.status).toBe(422);
  });

  it("measures the body in bytes", async () => {
    const res = await handleContact(post({ ...valid, message: "€".repeat(7000) }), deps());
    expect(res.status).toBe(413);
  });

  it("pretends success for the honeypot without sending", async () => {
    const d = deps();
    const res = await handleContact(post({ ...valid, company: "bot" }), d);
    expect(res.status).toBe(200);
    expect(d.mailer).not.toHaveBeenCalled();
  });

  it("rate limits repeat senders", async () => {
    const d = { ...deps(), limiter: createRateLimiter({ windowMs: 1000, max: 1 }) };
    await handleContact(post(valid), d);
    expect((await handleContact(post(valid), d)).status).toBe(429);
  });

  it("reports a missing provider and a failed send", async () => {
    expect((await handleContact(post(valid), { ...deps(), mailer: null })).status).toBe(503);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const mailer = vi.fn(async () => {
      throw new Error("down");
    });
    expect((await handleContact(post(valid), { ...deps(), mailer })).status).toBe(502);
  });
});
