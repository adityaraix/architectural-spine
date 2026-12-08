import { useId, useRef, useState } from "react";
import { contactConfig } from "@/data/contact";
import {
  postToEndpoint,
  validateContact,
  type ContactErrors,
  type ContactValues,
} from "@/lib/contact";
import { cn } from "@/lib/utils";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "failed" };

const EMPTY: ContactValues = { name: "", email: "", message: "" };

const fieldBase =
  "w-full rounded-none border border-line-mid bg-transparent px-4 py-3 text-[15px] text-foreground transition-colors duration-200 placeholder:text-tertiary-foreground hover:border-foreground focus:border-foreground focus-visible:outline-offset-2";

/** Rendered only when VITE_FORM_ENDPOINT is set; see CTASection. */
export function ContactForm() {
  const uid = useId();
  const [values, setValues] = useState<ContactValues>(EMPTY);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const honeypot = useRef<HTMLInputElement>(null);
  const refs = {
    name: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    message: useRef<HTMLTextAreaElement>(null),
  };

  const set = (key: keyof ContactValues) => (value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    if (status.kind === "sent" || status.kind === "failed") setStatus({ kind: "idle" });
  };

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (status.kind === "sending") return;
    // Bots fill hidden fields. Pretend it worked and send nothing.
    if (honeypot.current?.value) {
      setStatus({ kind: "sent" });
      return;
    }
    const found = validateContact(values);
    setErrors(found);
    const first = (["name", "email", "message"] as const).find((k) => found[k]);
    if (first) {
      refs[first].current?.focus();
      return;
    }

    setStatus({ kind: "sending" });
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    try {
      const ok = await postToEndpoint(contactConfig.formEndpoint, values, controller.signal);
      if (ok) {
        setValues(EMPTY);
        setStatus({ kind: "sent" });
      } else {
        setStatus({ kind: "failed" });
      }
    } catch {
      setStatus({ kind: "failed" });
    } finally {
      window.clearTimeout(timer);
    }
  }

  const err = (key: keyof ContactValues) => errors[key];
  const describedBy = (key: keyof ContactValues) => (err(key) ? `${uid}-${key}-err` : undefined);

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Contact form" className="relative space-y-6">
      {/* Hidden from people, visible to bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Leave this empty
          <input ref={honeypot} type="text" name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Field id={`${uid}-name`} label="Name" error={err("name")} errorId={`${uid}-name-err`}>
          <input
            ref={refs.name}
            required
            id={`${uid}-name`}
            name="name"
            type="text"
            autoComplete="name"
            value={values.name}
            onChange={(e) => set("name")(e.target.value)}
            aria-invalid={err("name") ? true : undefined}
            aria-describedby={describedBy("name")}
            className={cn(fieldBase, err("name") && "border-foreground")}
          />
        </Field>
        <Field id={`${uid}-email`} label="Email" error={err("email")} errorId={`${uid}-email-err`}>
          <input
            ref={refs.email}
            required
            id={`${uid}-email`}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={values.email}
            onChange={(e) => set("email")(e.target.value)}
            aria-invalid={err("email") ? true : undefined}
            aria-describedby={describedBy("email")}
            className={cn(fieldBase, err("email") && "border-foreground")}
          />
        </Field>
      </div>

      <Field
        id={`${uid}-message`}
        label="What are you building?"
        error={err("message")}
        errorId={`${uid}-message-err`}
      >
        <textarea
          ref={refs.message}
          required
          id={`${uid}-message`}
          name="message"
          rows={6}
          value={values.message}
          onChange={(e) => set("message")(e.target.value)}
          aria-invalid={err("message") ? true : undefined}
          aria-describedby={describedBy("message")}
          className={cn(fieldBase, "resize-y", err("message") && "border-foreground")}
        />
      </Field>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="submit"
          disabled={status.kind === "sending"}
          aria-busy={status.kind === "sending"}
          className="group relative inline-flex h-12 items-center justify-center gap-2 rounded-none bg-accent-strong px-8 text-[14px] font-medium uppercase tracking-[0.04em] text-white transition-[opacity,box-shadow,transform] duration-200 ease-[var(--ease-arch)] hover:shadow-xl hover:shadow-accent-glow focus-visible:outline-foreground active:scale-95 disabled:cursor-wait disabled:opacity-70 disabled:shadow-none disabled:active:scale-100"
        >
          {status.kind === "sending" ? "Sending…" : "Send message"}
          <span aria-hidden="true">→</span>
        </button>

        {/* Live regions exist before they have text, so screen readers announce the changes. */}
        <p role="status" aria-live="polite" className="label-mono text-foreground">
          {status.kind === "sent" && "Sent. Thank you, I will reply by email."}
        </p>
        <p role="alert" className="label-mono text-foreground">
          {status.kind === "failed" &&
            "Could not send. Please try again, or write to me directly using the links."}
        </p>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  error,
  errorId,
  children,
}: {
  id: string;
  label: string;
  error: string | undefined;
  errorId: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="label-mono mb-2 block text-secondary-foreground">
        {label}
      </label>
      {children}
      {error && (
        <p id={errorId} className="label-mono mt-2 text-foreground">
          <span aria-hidden="true">! </span>
          {error}
        </p>
      )}
    </div>
  );
}
