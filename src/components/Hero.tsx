import { ActionButton } from "@/components/ui/action-button";
import { HeroDiagram } from "@/components/HeroDiagram";
import { availability } from "@/data/site";
import { SHEETS, SHEET_TOTAL } from "@/data/navigation";

export function Hero() {
  return (
    <section
      id="hero"
      aria-labelledby="hero-title"
      className="relative flex min-h-[78svh] items-center pt-28 pb-14 md:min-h-[72vh] md:pt-28"
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 md:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.35fr_1fr] lg:gap-8">
          <div>
            <p className="label-mono flex items-center gap-3 text-secondary-foreground">
              <span aria-hidden="true" className="h-px w-8 bg-accent" />
              Portfolio · {SHEETS.hero} / {SHEET_TOTAL}
            </p>
            <h1 id="hero-title" className="display-hero mt-6">
              Aditya Rai
              <span className="block text-secondary-foreground">Software Engineer</span>
            </h1>

            <p className="mt-8 max-w-[600px] text-[19px] leading-[1.45] md:text-[26px]">
              I build applications people enjoy using: clean interfaces, solid backends, and AI
              where it actually helps.
            </p>

            <p className="label-mono mt-5 max-w-[600px] text-secondary-foreground">
              Full-stack · FastAPI · Next.js · Applied AI · Cloud deployment
            </p>

            {availability.show && (
              <p className="mt-6 inline-flex items-center gap-3 text-[14px] text-foreground">
                <span aria-hidden="true" className="size-2 rotate-45 bg-accent" />
                <span>
                  {availability.text}
                  {availability.location ? ` · ${availability.location}` : ""}
                </span>
              </p>
            )}

            <div className="mt-10 flex flex-wrap gap-4">
              <ActionButton href="#work" variant="accent" size="lg">
                View work
              </ActionButton>
              <ActionButton href="#contact" variant="secondary" size="lg">
                Let&apos;s work together
              </ActionButton>
            </div>
          </div>

          <div className="hidden items-center justify-center lg:flex">
            <HeroDiagram />
          </div>
        </div>
      </div>
    </section>
  );
}
