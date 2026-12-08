import { experience } from "@/data/experience";
import { SHEETS, SHEET_TOTAL } from "@/data/navigation";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";

/** Presented like a drawing revision log: newest revision first. */
export function ExperienceSection() {
  return (
    <section id="experience" aria-labelledby="experience-heading" className="py-16 md:py-20">
      <div className="mx-auto max-w-[1200px] px-4 md:px-8">
        <SectionHeading
          id="experience-heading"
          label="Experience"
          sheet={SHEETS.experience}
          total={SHEET_TOTAL}
        />
        <div className="mt-8">
          {experience.map((company, ci) => (
            <div key={company.id}>
              <Reveal delayIndex={ci} step={0.06}>
                <h3 className="pt-4 text-[20px] md:text-[24px]">{company.name}</h3>
                <p className="label-mono mt-2 text-tertiary-foreground">Revision log</p>
              </Reveal>
              <ol className="mt-4">
                {company.roles.map((role, ri) => (
                  <li
                    key={role.id}
                    className="grid grid-cols-1 gap-x-8 gap-y-6 border-t border-hairline py-8 lg:grid-cols-[28%_1fr] lg:py-10"
                  >
                    <Reveal delayIndex={ri} step={0.06}>
                      <p className="label-mono text-accent-text">{role.rev}</p>
                      <p className="mt-2 text-[16px] font-medium">{role.title}</p>
                      <p className="label-mono mt-2 text-secondary-foreground">
                        {role.start} — {role.end}
                      </p>
                    </Reveal>
                    <Reveal delayIndex={ri + 1} step={0.06}>
                      <ul className="divide-y divide-hairline border-y border-hairline">
                        {role.projects.map((project) => (
                          <li
                            key={project.name}
                            className="grid grid-cols-1 gap-x-8 gap-y-2 py-5 md:grid-cols-[34%_1fr]"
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
