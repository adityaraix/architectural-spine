import type { ReactNode } from "react";
import { ExternalLink } from "@/components/shared/ExternalLink";
import { textLinkClass } from "@/components/shared/styles";
import type { Project } from "@/data/projects";

/**
 * The outbound links of a project. Only non-empty URLs are shown, so there are no dead links.
 * `children` adds page-specific links after the landing page link.
 */
export function ProjectLinks({
  project,
  className,
  children,
}: {
  project: Project;
  className?: string;
  children?: ReactNode;
}) {
  const { landing, source, demo } = project.links;
  return (
    <ul className={className}>
      <li>
        <ExternalLink href={landing} className={textLinkClass}>
          View landing page
        </ExternalLink>
      </li>
      {children}
      {source && (
        <li>
          <ExternalLink href={source} className={textLinkClass}>
            Source code
          </ExternalLink>
        </li>
      )}
      {demo && (
        <li>
          <ExternalLink href={demo} className={textLinkClass}>
            Live demo
          </ExternalLink>
        </li>
      )}
    </ul>
  );
}
