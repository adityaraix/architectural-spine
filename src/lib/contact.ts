export interface ContactValues {
  name: string;
  email: string;
  message: string;
}

export type ContactErrors = Partial<Record<keyof ContactValues, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MIN_MESSAGE = 10;

export function validateContact(values: ContactValues): ContactErrors {
  const errors: ContactErrors = {};
  if (values.name.trim().length < 1) errors.name = "Enter your name.";
  if (!EMAIL.test(values.email.trim())) errors.email = "Enter a valid email address.";
  if (values.message.trim().length < MIN_MESSAGE)
    errors.message = `Write at least ${MIN_MESSAGE} characters about what you are building.`;
  return errors;
}

/** Sends to Formspree (or any form service that accepts JSON). Resolves true on a 2xx answer. */
export async function postToEndpoint(
  endpoint: string,
  values: ContactValues,
  signal?: AbortSignal,
): Promise<boolean> {
  const init: RequestInit = {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      name: values.name.trim(),
      email: values.email.trim(),
      message: values.message.trim(),
    }),
  };
  if (signal) init.signal = signal;
  const res = await fetch(endpoint.trim(), init);
  return res.ok;
}
