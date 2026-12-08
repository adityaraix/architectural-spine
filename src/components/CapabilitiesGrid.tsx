import { Cloud, LayoutTemplate, Server, Sparkles, type LucideIcon } from "lucide-react";
import { capabilities } from "@/data/capabilities";
import { SHEETS, SHEET_TOTAL } from "@/data/navigation";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";

const icons: Record<string, LucideIcon> = {
  frontend: LayoutTemplate,
  backend: Server,
  ai: Sparkles,
  cloud: Cloud,
};

export function CapabilitiesGrid() {
  return (
    <section id="capabilities" aria-labelledby="capabilities-heading" className="py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-4 md:px-8">
        <SectionHeading
          id="capabilities-heading"
          label="Capabilities"
          title="What I bring to a product"
          sheet={SHEETS.capabilities}
          total={SHEET_TOTAL}
        />
        <ul className="mt-10 grid grid-cols-1 border-l border-t border-hairline sm:grid-cols-2 xl:grid-cols-4">
          {capabilities.map((capability, i) => {
            const Icon = icons[capability.id] ?? LayoutTemplate;
            return (
              <li
                key={capability.id}
                className="cell-bar relative border-b border-r border-hairline transition-colors duration-300 hover:bg-surface"
              >
                <Reveal delayIndex={i} step={0.06} axis="y" className="h-full p-6 md:p-8">
                  <div className="flex items-center justify-between">
                    <Icon
                      className="size-6 text-accent-text"
                      strokeWidth={1.25}
                      aria-hidden="true"
                    />
                    <span aria-hidden="true" className="label-mono text-tertiary-foreground">
                      C-{String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-8 text-[20px] leading-[1.15]">{capability.title}</h3>
                  <p className="mt-3 text-[14px] leading-[1.65] text-secondary-foreground md:text-[15px]">
                    {capability.description}
                  </p>
                  {capability.technologies && (
                    <p className="label-mono mt-6 break-words border-t border-hairline pt-4 text-tertiary-foreground">
                      {capability.technologies}
                    </p>
                  )}
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
