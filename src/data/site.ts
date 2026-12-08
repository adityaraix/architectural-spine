/**
 * Site-wide settings. Everything environment-specific comes from VITE_* variables so nothing is
 * hardcoded; see .env.example.
 */

/** TODO(Aditya): set VITE_SITE_URL to the final domain, e.g. https://example.com (no trailing slash). */
export const SITE_URL: string = (import.meta.env["VITE_SITE_URL"] ?? "").trim().replace(/\/+$/, "");

export const SITE_NAME = "Aditya Rai";

/** Absolute URL when the domain is known, otherwise a root-relative path. */
export function absoluteUrl(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${p}`;
}

/**
 * A small status line shown under the hero pitch. Hidden until `show` is true.
 * TODO(Aditya): decide whether to show this and what it should say.
 */
export interface Availability {
  show: boolean;
  text: string;
  location: string;
}

export const availability: Availability = {
  show: false,
  text: "Open to opportunities", // TODO(Aditya): placeholder wording
  location: "", // TODO(Aditya): e.g. "India · Remote-friendly"; leave empty to omit
};
