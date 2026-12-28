import { describe, expect, it } from "vitest";
import { MAX_LENGTH, validateContact } from "../src/services/contact/validation";

const valid = { name: "Ada", email: "ada@example.com", message: "I need a dashboard built." };

describe("validateContact", () => {
  it("accepts a complete message", () => {
    expect(validateContact(valid)).toEqual({});
  });

  it("reports every empty field", () => {
    expect(Object.keys(validateContact({ name: " ", email: "", message: "" }))).toEqual([
      "name",
      "email",
      "message",
    ]);
  });

  it.each(["no-at-sign", "a@b", "a@b.com,c@d.com", "<a@b.com>", "a b@c.com"])(
    "rejects the address %s",
    (email) => {
      expect(validateContact({ ...valid, email }).email).toBeDefined();
    },
  );

  it("limits field lengths", () => {
    const errors = validateContact({
      ...valid,
      name: "n".repeat(MAX_LENGTH.name + 1),
      message: "m".repeat(MAX_LENGTH.message + 1),
    });
    expect(errors.name).toBeDefined();
    expect(errors.message).toBeDefined();
  });
});
