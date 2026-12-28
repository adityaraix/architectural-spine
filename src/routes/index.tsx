import { createFileRoute } from "@tanstack/react-router";

import { Header } from "@/components/layout/Header";
import { Hero } from "@/components/sections/Hero";
import { ScrollLine } from "@/components/layout/ScrollLine";
import { WorkSection } from "@/components/sections/WorkSection";
import { CapabilitiesGrid } from "@/components/sections/CapabilitiesGrid";
import { ExperienceSection } from "@/components/sections/ExperienceSection";
import { AboutSection } from "@/components/sections/AboutSection";
import { CTASection } from "@/components/sections/CTASection";
import { Footer } from "@/components/layout/Footer";
import { SkipLink } from "@/components/shared/SkipLink";
import { DraftingBackground } from "@/components/layout/DraftingBackground";
import { socialProfiles } from "@/data/contact";
import { SITE_URL } from "@/data/site";
import { pageHead } from "@/lib/seo";

const TITLE = "Aditya Rai, Software Engineer";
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
      <SkipLink />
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
