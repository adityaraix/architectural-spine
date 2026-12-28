import { useRef, useState, type FormEvent } from "react";
import { sendContactMessage, type SendResult } from "@/services/contact/client";
import {
  validateContact,
  type ContactErrors,
  type ContactValues,
} from "@/services/contact/validation";

export type FormStatus = "idle" | "sending" | SendResult;

const EMPTY: ContactValues = { name: "", email: "", message: "" };
const FIELDS = ["name", "email", "message"] as const;

/** Form state and submission. The component only renders what this returns. */
export function useContactForm(endpoint: string) {
  const [values, setValues] = useState<ContactValues>(EMPTY);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<FormStatus>("idle");
  const honeypotRef = useRef<HTMLInputElement>(null);
  const fieldRefs = {
    name: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    message: useRef<HTMLTextAreaElement>(null),
  };

  const setField = (key: keyof ContactValues, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    if (status !== "idle" && status !== "sending") setStatus("idle");
  };

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (status === "sending") return;
    // Bots fill hidden fields. Pretend it worked and send nothing.
    if (honeypotRef.current?.value) {
      setStatus("sent");
      return;
    }
    const found = validateContact(values);
    setErrors(found);
    const invalid = FIELDS.find((key) => found[key]);
    if (invalid) {
      fieldRefs[invalid].current?.focus();
      return;
    }

    setStatus("sending");
    const result = await sendContactMessage(endpoint, values);
    if (result === "sent") setValues(EMPTY);
    setStatus(result);
  }

  return { values, errors, status, honeypotRef, fieldRefs, setField, onSubmit };
}
