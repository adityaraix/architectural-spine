import { ActionButton } from "@/components/ui/action-button";
import { availability } from "@/data/site";
import { SHEETS, SHEET_TOTAL } from "@/data/navigation";

const titleBlock: [string, string][] = [
  ["Project", "Portfolio"],
  ["Drawn by", "A. Rai"],
  ["Sheet", `${SHEETS.hero} / ${SHEET_TOTAL}`],
  ["Rev", "A"],
];

export function Hero() {
  return (
    <section
      id="hero"
      aria-labelledby="hero-title"
      className="relative flex min-h-[70svh] items-center pt-28 pb-12 md:min-h-[62vh] md:pt-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 md:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-[640px]">
            <h1
              id="hero-title"
              className="text-[32px] leading-[1.15] md:text-[40px] xl:text-[48px]"
            >
              Aditya Rai
              <span className="block text-secondary-foreground">Software Engineer</span>
            </h1>

            <p className="mt-6 max-w-[560px] text-[18px] leading-[1.4] md:text-[24px]">
              I build applications people enjoy using: clean interfaces, solid backends, and AI
              where it actually helps.
            </p>

            <p className="label-mono mt-4 max-w-[560px] text-secondary-foreground">
              Full-stack · FastAPI · Next.js · Applied AI · Cloud deployment
            </p>

            {availability.show && (
              <p className="mt-5 inline-flex items-center gap-3 text-[14px] text-foreground">
                <span aria-hidden="true" className="size-2 rotate-45 bg-accent" />
                <span>
                  {availability.text}
                  {availability.location ? ` · ${availability.location}` : ""}
                </span>
              </p>
            )}

            <div className="mt-8 flex flex-wrap gap-4">
              <ActionButton href="#work" variant="accent">
                View work
              </ActionButton>
              <ActionButton href="#contact" variant="secondary">
                Let&apos;s work together
              </ActionButton>
            </div>
          </div>

          {/* Drawing title block: decorative metadata, the same facts are in the page text. */}
          <dl
            aria-hidden="true"
            className="title-block grid w-full max-w-[320px] grid-cols-2 border border-line-mid text-secondary-foreground"
          >
            {titleBlock.map(([k, v], i) => (
              <div
                key={k}
                className={`flex flex-col gap-1 px-3 py-2 ${i % 2 === 0 ? "border-r border-line-mid" : ""} ${i > 1 ? "border-t border-line-mid" : ""}`}
              >
                <dt className="text-tertiary-foreground">{k}</dt>
                <dd className="text-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
