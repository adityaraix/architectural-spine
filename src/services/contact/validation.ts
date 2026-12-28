/** Shared by the form (browser) and the API (server), so both apply the same rules. */
export interface ContactValues {
  name: string;
  email: string;
  message: string;
}

export type ContactErrors = Partial<Record<keyof ContactValues, string>>;

// Angle brackets, commas, quotes and semicolons are refused: they have meaning in mail headers.
const EMAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/;
export const MIN_MESSAGE = 10;
export const MAX_LENGTH = { name: 100, email: 254, message: 5000 } as const;

export function validateContact(values: ContactValues): ContactErrors {
  const errors: ContactErrors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const message = values.message.trim();

  if (!name) errors.name = "Enter your name.";
  else if (name.length > MAX_LENGTH.name)
    errors.name = `Keep your name under ${MAX_LENGTH.name} characters.`;

  if (!EMAIL.test(email) || email.length > MAX_LENGTH.email)
    errors.email = "Enter a valid email address.";

  if (message.length < MIN_MESSAGE)
    errors.message = `Write at least ${MIN_MESSAGE} characters about what you are building.`;
  else if (message.length > MAX_LENGTH.message)
    errors.message = `Keep your message under ${MAX_LENGTH.message} characters.`;

  return errors;
}
