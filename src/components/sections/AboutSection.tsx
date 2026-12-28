import { sheetOf, SHEET_TOTAL } from "@/config/sections";
import { Reveal } from "@/components/shared/Reveal";
import { SectionHeading } from "@/components/shared/SectionHeading";

const paragraphs = [
  "When Alexa and Siri first appeared, all I knew was basic if/else logic. I kept wondering what happens when you say something the code never planned for. Those assistants failed in exactly those moments, and that curiosity pulled me into NLP and audio processing, and then into designing whole systems around them.",
  "Today I work across the full path of a product: understanding the problem, designing the architecture, building a clean interface and a reliable backend, adding AI where it earns its place, and getting it into production. I start small, put it in front of real usage, and iterate on evidence.",
  "Away from the keyboard I train karate, lift, and run. I'm drawn to adventure sports, trekking and biking most of all.",
];

export function AboutSection() {
  return (
    <section id="about" aria-labelledby="about-heading" className="screen">
      <div className="mx-auto w-full max-w-[1120px] px-6 md:px-12">
        <SectionHeading
          id="about-heading"
          label="About"
          title="About me"
          sheet={sheetOf("about")}
          total={SHEET_TOTAL}
        />
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[45%_1fr] lg:gap-16">
          <Reveal>
            <p className="border-l-2 border-accent pl-6 text-[26px] leading-[1.15] tracking-[-0.02em] md:text-[40px]">
              I turn ideas into working software.
            </p>
          </Reveal>
          <div className="max-w-[640px] space-y-4">
            {paragraphs.map((text, i) => (
              <Reveal key={i} delayIndex={i + 1}>
                <p className="text-[15px] leading-[1.7] text-secondary-foreground md:text-[17px]">
                  {text}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
