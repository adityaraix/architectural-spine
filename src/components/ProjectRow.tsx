import { Link } from "@tanstack/react-router";
import type { Project } from "@/data/projects";

const linkClass =
  "label-mono inline-flex min-h-11 items-center gap-2 text-foreground underline-offset-4 hover:text-accent-text hover:underline";

export function ProjectRow({ project, priority }: { project: Project; priority?: boolean }) {
  const { links } = project;
  const headingId = `${project.id}-title`;

  return (
    <article
      aria-labelledby={headingId}
      className="lift grid grid-cols-1 gap-8 border-t border-hairline py-12 md:py-16 lg:grid-cols-[42%_1fr] lg:items-center lg:gap-14"
    >
      <div className="order-2 lg:order-1">
        <p aria-hidden="true" className="outline-numeral mb-4 text-[56px] md:text-[80px]">
          {project.drawing.replace("DWG-", "")}
        </p>
        <p className="label-mono flex flex-wrap items-center gap-x-3 gap-y-1 text-tertiary-foreground">
          <span>{project.drawing}</span>
          <span className="border border-hairline px-2 py-0.5 text-secondary-foreground">
            {project.badge}
          </span>
        </p>
        <h3 id={headingId} className="mt-3 text-[24px] leading-[1.1] md:text-[32px]">
          {project.title}
        </h3>
        <p className="mt-3 max-w-[460px] text-[14px] text-secondary-foreground md:text-[16px]">
          {project.description}
        </p>
        <p className="label-mono mt-5 text-secondary-foreground">Role: {project.role}</p>
        <p className="label-mono mt-2 break-words text-tertiary-foreground">
          {project.technologies.join(" · ")}
        </p>
        {project.fact && (
          <p className="mt-5 max-w-[460px] border-l border-line-mid pl-4 text-[14px] text-secondary-foreground">
            {project.fact}
          </p>
        )}

        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-1">
          <li>
            <a href={links.landing} target="_blank" rel="noopener noreferrer" className={linkClass}>
              View landing page <span aria-hidden="true">↗</span>
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
          {project.caseStudy && (
            <li>
              <Link
                to="/case-studies/$slug"
                params={{ slug: project.caseStudy }}
                className={linkClass}
              >
                Read case study <span aria-hidden="true">→</span>
              </Link>
            </li>
          )}
          {links.source && (
            <li>
              <a
                href={links.source}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                Source code <span aria-hidden="true">↗</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          )}
          {links.demo && (
            <li>
              <a href={links.demo} target="_blank" rel="noopener noreferrer" className={linkClass}>
                Live demo <span aria-hidden="true">↗</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          )}
        </ul>
      </div>

      <div className="order-1 lg:order-2">
        <div className="reg-marks relative pb-6 pr-6">
          <div className="overflow-hidden border border-hairline bg-surface">
            <img
              src={project.image.src}
              alt={project.image.alt}
              width={project.image.width}
              height={project.image.height}
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              {...(priority ? { fetchPriority: "high" as const } : {})}
              className="zoom-img aspect-video h-auto w-full object-cover"
            />
          </div>
          {/* Dimension lines: purely decorative, hidden from assistive tech. */}
          <div
            aria-hidden="true"
            className="label-mono absolute bottom-0 left-0 right-6 flex items-center gap-2 text-[11px] text-tertiary-foreground"
          >
            <span className="h-2 w-px bg-line-mid" />
            <span className="h-px flex-1 bg-line-soft" />
            <span>{project.image.width} PX</span>
            <span className="h-px flex-1 bg-line-soft" />
            <span className="h-2 w-px bg-line-mid" />
          </div>
          <div
            aria-hidden="true"
            className="label-mono absolute bottom-6 right-0 top-0 hidden w-6 flex-col items-center gap-2 text-[11px] text-tertiary-foreground sm:flex"
          >
            <span className="h-px w-2 bg-line-mid" />
            <span className="w-px flex-1 bg-line-soft" />
            <span className="[writing-mode:vertical-rl]">{project.image.height} PX</span>
            <span className="w-px flex-1 bg-line-soft" />
            <span className="h-px w-2 bg-line-mid" />
          </div>
        </div>
      </div>
    </article>
  );
}
