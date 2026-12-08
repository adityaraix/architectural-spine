import { projects } from "@/data/projects";
import { SHEETS, SHEET_TOTAL } from "@/data/navigation";
import { ProjectRow } from "@/components/ProjectRow";
import { SectionHeading } from "@/components/SectionHeading";

export function WorkSection() {
  return (
    <section id="work" aria-labelledby="work-heading" className="py-16 md:py-20">
      <div className="mx-auto max-w-[1200px] px-4 md:px-8">
        <SectionHeading
          id="work-heading"
          label="Work"
          title="Selected work"
          sheet={SHEETS.work}
          total={SHEET_TOTAL}
        />
        <p className="mt-5 max-w-[620px] text-[15px] text-secondary-foreground md:text-[17px]">
          Four projects, each built solo from design to deployment.
        </p>
        <div className="mt-8">
          {projects.map((project, i) => (
            <ProjectRow key={project.id} project={project} priority={i === 0} />
          ))}
        </div>
      </div>
    </section>
  );
}
