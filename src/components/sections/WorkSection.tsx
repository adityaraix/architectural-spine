import { projects } from "@/data/projects";
import { sheetOf, SHEET_TOTAL } from "@/config/sections";
import { ProjectRow } from "@/components/work/ProjectRow";
import { SectionHeading } from "@/components/shared/SectionHeading";

/** One screen per project; the section heading shares the first screen. */
export function WorkSection() {
  return (
    <section id="work" aria-labelledby="work-heading">
      {projects.map((project, i) => (
        <div key={project.id} className="screen">
          <div className="mx-auto w-full max-w-[1120px] px-6 md:px-12">
            {i === 0 && (
              <div className="mb-8 md:mb-10">
                <SectionHeading
                  id="work-heading"
                  label="Work"
                  title="Selected work"
                  sheet={sheetOf("work")}
                  total={SHEET_TOTAL}
                />
              </div>
            )}
            <ProjectRow project={project} priority={i === 0} />
          </div>
        </div>
      ))}
    </section>
  );
}
