import { experience } from "@/data/experience";
import { sheetOf, SHEET_TOTAL } from "@/config/sections";
import { Reveal } from "@/components/shared/Reveal";
import { SectionHeading } from "@/components/shared/SectionHeading";

/** Presented like a drawing revision log: newest revision first. */
export function ExperienceSection() {
  return (
    <section id="experience" aria-labelledby="experience-heading" className="screen">
      <div className="mx-auto w-full max-w-[1120px] px-6 md:px-12">
        <SectionHeading
          id="experience-heading"
          label="Experience"
          title="Where I have worked"
          sheet={sheetOf("experience")}
          total={SHEET_TOTAL}
        />
        <div className="mt-6">
          {experience.map((company, ci) => (
            <div key={company.id}>
              <Reveal delayIndex={ci} step={0.06}>
                <h3 className="text-[22px] md:text-[26px]">{company.name}</h3>
              </Reveal>
              <ol className="relative mt-4 border-l border-line-mid">
                {company.roles.map((role, ri) => (
                  <li
                    key={role.id}
                    className="relative grid grid-cols-1 gap-x-8 gap-y-6 py-4 pl-6 md:pl-10 lg:grid-cols-[28%_1fr] lg:py-5"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -left-[6px] top-6 size-[11px] rotate-45 border border-accent bg-background lg:top-7"
                    />
                    <Reveal delayIndex={ri} step={0.06}>
                      <p className="label-mono text-accent-text">{role.rev}</p>
                      <p className="mt-2 text-[16px] font-medium">{role.title}</p>
                      <p className="label-mono mt-2 text-secondary-foreground">
                        {role.start}, {role.end}
                      </p>
                    </Reveal>
                    <Reveal delayIndex={ri + 1} step={0.06}>
                      <ul className="divide-y divide-hairline border-y border-hairline">
                        {role.projects.map((project) => (
                          <li
                            key={project.name}
                            className="grid grid-cols-1 gap-x-8 gap-y-2 py-3 md:grid-cols-[34%_1fr]"
                          >
                            <p className="text-[14px] font-medium">{project.name}</p>
                            <div>
                              <p className="text-[14px] text-secondary-foreground md:text-[15px]">
                                {project.text}
                              </p>
                              {project.stack && project.stack.length > 0 && (
                                <p className="label-mono mt-2 break-words text-tertiary-foreground">
                                  {project.stack.join(" · ")}
                                </p>
                              )}
                              {project.impact && (
                                <p className="mt-2 text-[14px] text-foreground">{project.impact}</p>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </Reveal>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
