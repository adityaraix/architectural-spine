import { useId } from "react";
import { useContactForm } from "@/components/contact/useContactForm";
import { contactConfig } from "@/data/contact";
import { MAX_LENGTH, type ContactValues } from "@/services/contact/validation";
import { cn } from "@/lib/utils";

const fieldBase =
  "w-full rounded-none border border-line-mid bg-transparent px-4 py-3 text-[15px] text-foreground transition-colors duration-200 placeholder:text-tertiary-foreground hover:border-foreground focus:border-foreground focus-visible:outline-offset-2";

/** Rendered only when VITE_FORM_ENDPOINT is set; see CTASection. */
export function ContactForm() {
  const uid = useId();
  const { values, errors, status, honeypotRef, fieldRefs, setField, onSubmit } = useContactForm(
    contactConfig.formEndpoint,
  );

  const err = (key: keyof ContactValues) => errors[key];
  const describedBy = (key: keyof ContactValues) => (err(key) ? `${uid}-${key}-err` : undefined);

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Contact form" className="relative space-y-6">
      {/* Hidden from people, visible to bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Leave this empty
          <input ref={honeypotRef} type="text" name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Field id={`${uid}-name`} label="Name" error={err("name")} errorId={`${uid}-name-err`}>
          <input
            ref={fieldRefs.name}
            required
            id={`${uid}-name`}
            name="name"
            type="text"
            autoComplete="name"
            value={values.name}
            maxLength={MAX_LENGTH.name}
            onChange={(e) => setField("name", e.target.value)}
            aria-invalid={err("name") ? true : undefined}
            aria-describedby={describedBy("name")}
            className={cn(fieldBase, err("name") && "border-foreground")}
          />
        </Field>
        <Field id={`${uid}-email`} label="Email" error={err("email")} errorId={`${uid}-email-err`}>
          <input
            ref={fieldRefs.email}
            required
            id={`${uid}-email`}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={values.email}
            maxLength={MAX_LENGTH.email}
            onChange={(e) => setField("email", e.target.value)}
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
          ref={fieldRefs.message}
          required
          id={`${uid}-message`}
          name="message"
          rows={6}
          value={values.message}
          maxLength={MAX_LENGTH.message}
          onChange={(e) => setField("message", e.target.value)}
          aria-invalid={err("message") ? true : undefined}
          aria-describedby={describedBy("message")}
          className={cn(fieldBase, "resize-y", err("message") && "border-foreground")}
        />
      </Field>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="submit"
          disabled={status === "sending"}
          aria-busy={status === "sending"}
          className="group relative inline-flex h-12 items-center justify-center gap-2 rounded-none bg-accent-strong px-8 text-[14px] font-medium uppercase tracking-[0.04em] text-white transition-[opacity,box-shadow,transform] duration-200 ease-[var(--ease-arch)] hover:shadow-xl hover:shadow-accent-glow focus-visible:outline-foreground active:scale-95 disabled:cursor-wait disabled:opacity-70 disabled:shadow-none disabled:active:scale-100"
        >
          {status === "sending" ? "Sending…" : "Send message"}
          <span aria-hidden="true">→</span>
        </button>

        {/* Live regions exist before they have text, so screen readers announce the changes. */}
        <p role="status" aria-live="polite" className="label-mono text-foreground">
          {status === "sent" && "Sent. Thank you, I will reply by email."}
        </p>
        <p role="alert" className="label-mono text-foreground">
          {status === "failed" &&
            "Could not send. Please try again, or write to me directly using the links."}
          {status === "rate_limited" &&
            "Too many messages just now. Please wait a few minutes, or email me directly."}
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
