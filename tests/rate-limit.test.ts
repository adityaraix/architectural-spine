import { describe, expect, it } from "vitest";
import { createRateLimiter } from "../src/services/contact/rate-limit";

describe("createRateLimiter", () => {
  it("limits after `max` hits and recovers after the window", () => {
    let time = 0;
    const limiter = createRateLimiter({ windowMs: 1000, max: 2, now: () => time });
    expect([1, 2, 3].map(() => limiter.isLimited("a"))).toEqual([false, false, true]);
    time = 1000;
    expect(limiter.isLimited("a")).toBe(false);
  });

  it("evicts only the least recently seen key when full", () => {
    const limiter = createRateLimiter({ windowMs: 1000, max: 1, maxKeys: 2, now: () => 0 });
    limiter.isLimited("old");
    limiter.isLimited("busy");
    limiter.isLimited("new");
    expect(limiter.isLimited("busy")).toBe(true);
    expect(limiter.isLimited("old")).toBe(false);
  });
});
