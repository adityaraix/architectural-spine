import projectCis from "@/assets/project-cis.webp";
import projectClaudeControlCenter from "@/assets/project-claude-control-center.webp";
import projectGatigrid from "@/assets/project-gatigrid.webp";
import projectWaypoint from "@/assets/project-waypoint.webp";

export interface ProjectLinks {
  /** Landing page served by this site. */
  landing: string;
  /** Public source repository. TODO(Aditya): add each repo URL; empty means no link is shown. */
  source: string;
  /** Live demo. TODO(Aditya): add each demo URL; empty means no link is shown. */
  demo: string;
}

export interface Project {
  id: string;
  /** Drawing number shown on the row: DWG-01 .. DWG-04. */
  drawing: string;
  title: string;
  description: string;
  /** What kind of project it is, stated plainly. */
  badge: string;
  role: string;
  technologies: string[];
  /** One line that can be confirmed in the code. Omitted when nothing could be verified. */
  fact?: string;
  image: { src: string; alt: string; width: number; height: number };
  links: ProjectLinks;
  /** Slug of the case study page, when there is one. */
  caseStudy?: string;
}

const ROLE = "Solo, design to deployment";

/**
 * The work shown on the site. Edit here, not in components. Each row only renders links that have
 * a non-empty URL, so there are never dead links.
 */
export const projects: Project[] = [
  {
    id: "cis",
    drawing: "DWG-01",
    title: "Compass, AI Support Intelligence",
    description:
      "Keeps support tickets, chats and calls in one place and drafts replies for agents.",
    badge: "Hackathon prototype",
    // TODO(Aditya): state your exact role in the team.
    role: "Team project",
    technologies: ["Next.js", "FastAPI", "PostgreSQL", "Redis", "Twilio"],
    fact: "The AI writes a draft reply only when an agent asks, and a person decides whether to send it.",
    image: {
      src: projectCis,
      alt: "Compass landing page: get a draft reply for any support ticket, with an example made of sample data",
      width: 1280,
      height: 720,
    },
    links: { landing: "/projects/cis/landing-react/index.html", source: "", demo: "" },
    caseStudy: "compass",
  },
  {
    id: "claude-control-center",
    drawing: "DWG-02",
    title: "Claude Control Center",
    description:
      "Answer Claude Code's permission requests from your phone. A small tool that runs on your own Linux computer.",
    badge: "Personal tool",
    role: ROLE,
    technologies: ["Node.js", "TypeScript", "Server-Sent Events", "systemd", "Claude Agent SDK"],
    fact: "If the dashboard is down or slow, the permission hooks step aside: Claude Code shows its normal terminal prompt and nothing is approved automatically.",
    image: {
      src: projectClaudeControlCenter,
      alt: "Claude Control Center landing page: answer Claude Code from your phone, shown as a simulation",
      width: 1280,
      height: 720,
    },
    links: {
      landing: "/projects/claude-control-center/landing-react/index.html",
      source: "",
      demo: "",
    },
    caseStudy: "claude-control-center",
  },
  {
    id: "gatigrid",
    drawing: "DWG-03",
    title: "GatiGrid HRMS",
    description:
      "Staff clock in and request leave, and managers approve, in one system. No payroll.",
    badge: "Freelance project",
    // TODO(Aditya): the project README credits other contributors. State your share.
    role: "Developer",
    technologies: ["NestJS", "Prisma", "PostgreSQL", "React", "TypeScript"],
    fact: "A leave request goes to the employee's manager and then to HR, and each approval or rejection is recorded.",
    image: {
      src: projectGatigrid,
      alt: "GatiGrid HRMS landing page headline: attendance and leave for your team, in one place",
      width: 1280,
      height: 720,
    },
    links: { landing: "/projects/gatigrid/landing-html/index.html", source: "", demo: "" },
  },
  {
    id: "waypoint",
    drawing: "DWG-04",
    title: "Waypoint",
    description:
      "Map what you want to learn and get suggestions for what to do today. Optional AI help.",
    badge: "Learning project",
    // The Docker setup has never been run, so "deployment" is not claimed.
    role: "Solo project",
    technologies: ["Next.js", "Fastify", "Prisma", "PostgreSQL", "TypeScript"],
    fact: "Adding a prerequisite that would create a loop is rejected, and AI-suggested topics and links wait for your approval before they are saved.",
    image: {
      src: projectWaypoint,
      alt: "Waypoint landing page headline: know what to learn next",
      width: 1280,
      height: 720,
    },
    links: { landing: "/projects/waypoint/landing-html/index.html", source: "", demo: "" },
  },
];
