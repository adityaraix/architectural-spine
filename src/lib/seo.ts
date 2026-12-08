import { absoluteUrl, SITE_NAME, SITE_URL } from "@/data/site";

export const OG_IMAGE_PATH = "/og-image.png";

interface HeadInput {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
}

/**
 * Title, description, canonical, Open Graph and Twitter tags for a page.
 * Canonical and absolute og:url / og:image need VITE_SITE_URL. Until it is set they are left out
 * rather than pointing at a wrong host.
 */
export function pageHead({ title, description, path, type = "website" }: HeadInput) {
  const hasSite = SITE_URL !== "";
  const meta: Record<string, string>[] = [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: type },
    { property: "og:site_name", content: SITE_NAME },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    {
      property: "og:image",
      content: hasSite ? absoluteUrl(OG_IMAGE_PATH) : OG_IMAGE_PATH,
    },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    {
      property: "og:image:alt",
      content: "Aditya Rai, Software Engineer, on a drafting-sheet grid with a blue accent.",
    },
    {
      name: "twitter:image",
      content: hasSite ? absoluteUrl(OG_IMAGE_PATH) : OG_IMAGE_PATH,
    },
  ];
  if (hasSite) meta.push({ property: "og:url", content: absoluteUrl(path) });
  const links = hasSite ? [{ rel: "canonical", href: absoluteUrl(path) }] : [];
  return { meta, links };
}
