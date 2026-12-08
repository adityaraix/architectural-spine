import { projects } from "@/data/projects";
import { SHEETS, SHEET_TOTAL } from "@/data/navigation";
import { ProjectRow } from "@/components/ProjectRow";
import { SectionHeading } from "@/components/SectionHeading";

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
                  sheet={SHEETS.work}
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
