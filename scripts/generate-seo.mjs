// Writes public/robots.txt and public/sitemap.xml from VITE_SITE_URL (env var or .env file).
// Runs automatically before `npm run build`. Without a domain the sitemap is skipped and
// robots.txt omits the Sitemap line, rather than publishing a wrong host.
import { existsSync, readFileSync, writeFileSync, rmSync } from "node:fs";

function fromDotenv(name) {
  for (const file of [".env.local", ".env"]) {
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, "utf8").split("\n")) {
      const m = line.match(new RegExp(`^\\s*${name}\\s*=\\s*(.*)\\s*$`));
      if (m) return m[1].replace(/^["']|["']$/g, "");
    }
  }
  return "";
}

const site = (process.env.VITE_SITE_URL || fromDotenv("VITE_SITE_URL") || "")
  .trim()
  .replace(/\/+$/, "");
// Read the case study slugs from the data file, so a new case study cannot be forgotten here.
const studies = readFileSync("src/data/caseStudies.ts", "utf8");
const slugs = [...studies.matchAll(/^\s*slug: "([a-z0-9-]+)",$/gm)].map((m) => m[1]);
if (slugs.length === 0) throw new Error("generate-seo: no case study slugs found");
const paths = ["/", ...slugs.map((slug) => `/case-studies/${slug}`)];

let robots = "User-agent: *\nAllow: /\n";
if (site) {
  robots += `\nSitemap: ${site}/sitemap.xml\n`;
  const urls = paths.map((p) => `  <url><loc>${site}${p}</loc></url>`).join("\n");
  writeFileSync(
    "public/sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
  );
} else {
  rmSync("public/sitemap.xml", { force: true });
  console.warn(
    "generate-seo: VITE_SITE_URL is not set, so no sitemap was written. TODO(Aditya): set it.",
  );
}
writeFileSync("public/robots.txt", robots);
