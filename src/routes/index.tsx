import { createFileRoute } from "@tanstack/react-router";

import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { ScrollLine } from "@/components/ScrollLine";
import { WorkSection } from "@/components/WorkSection";
import { CapabilitiesGrid } from "@/components/CapabilitiesGrid";
import { ExperienceSection } from "@/components/ExperienceSection";
import { AboutSection } from "@/components/AboutSection";
import { CTASection } from "@/components/CTASection";
import { Footer } from "@/components/Footer";
import { DraftingBackground } from "@/components/DraftingBackground";
import { socialProfiles } from "@/data/contact";
import { SITE_URL } from "@/data/site";
import { pageHead } from "@/lib/seo";

const TITLE = "Aditya Rai — Software Engineer";
const DESCRIPTION =
  "Software engineer building applications with clean interfaces, solid backends and AI where it helps. Full-stack, FastAPI, Next.js, applied AI and cloud deployment.";

export const Route = createFileRoute("/")({
  head: () => {
    const { meta, links } = pageHead({ title: TITLE, description: DESCRIPTION, path: "/" });
    return {
      meta,
      links,
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Person",
            name: "Aditya Rai",
            jobTitle: "Software Engineer",
            description: DESCRIPTION,
            ...(SITE_URL ? { url: SITE_URL } : {}),
            sameAs: socialProfiles,
          }),
        },
      ],
    };
  },
  component: Index,
});

function Index() {
  return (
    <div id="top" className="min-h-screen bg-background text-foreground">
      <a
        href="#main"
        className="label-mono sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:border focus:border-hairline focus:bg-background focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <DraftingBackground />
      <div className="relative z-10">
        <Header />
        <ScrollLine />
        <main id="main" className="xl:pr-[148px]">
          <Hero />
          <WorkSection />
          <CapabilitiesGrid />
          <ExperienceSection />
          <AboutSection />
          <CTASection />
        </main>
        <div className="xl:pr-[148px]">
          <Footer />
        </div>
      </div>
    </div>
  );
}
