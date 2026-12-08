export interface ContactLink {
  id: string;
  label: string;
  url: string;
  external: boolean;
}

export const EMAIL = "adityarai.rai21@gmail.com";

/**
 * The contact form posts to Formspree. The endpoint is read from VITE_FORM_ENDPOINT at build time
 * (see .env.example and the README). Empty means the form is hidden and only the links show.
 */
export const contactConfig = {
  formEndpoint: (import.meta.env["VITE_FORM_ENDPOINT"] ?? "").trim(),
  email: EMAIL,
};

/** Always shown, in the contact section and the footer, whether or not the form is connected. */
export const contactLinks: ContactLink[] = [
  { id: "email", label: EMAIL, url: `mailto:${EMAIL}`, external: false },
  {
    id: "linkedin",
    label: "LinkedIn",
    url: "https://www.linkedin.com/in/adityaraix/",
    external: true,
  },
  { id: "github", label: "GitHub", url: "https://github.com/adityaraix", external: true },
];

/** Used for JSON-LD sameAs. */
export const socialProfiles: string[] = contactLinks.filter((l) => l.external).map((l) => l.url);
