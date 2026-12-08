import { capabilities } from "@/data/capabilities";
import { SHEETS, SHEET_TOTAL } from "@/data/navigation";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";

export function CapabilitiesGrid() {
  return (
    <section id="capabilities" aria-labelledby="capabilities-heading" className="py-16 md:py-20">
      <div className="mx-auto max-w-[1200px] px-4 md:px-8">
        <SectionHeading
          id="capabilities-heading"
          label="Capabilities"
          sheet={SHEETS.capabilities}
          total={SHEET_TOTAL}
        />
        <ul className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-4">
          {capabilities.map((capability, i) => (
            <li key={capability.id}>
              <Reveal delayIndex={i} step={0.06} axis="y" className="reg-marks h-full">
                <h3 className="text-[18px]">{capability.title}</h3>
                <p className="mt-3 text-[14px] text-secondary-foreground">
                  {capability.description}
                </p>
                {capability.technologies && (
                  <p className="label-mono mt-6 break-words text-tertiary-foreground">
                    {capability.technologies}
                  </p>
                )}
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
