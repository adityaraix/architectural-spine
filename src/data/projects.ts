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
    description: "Support platform with AI-assisted replies, voice calls and analytics.",
    badge: "Hackathon project",
    role: ROLE,
    technologies: ["Next.js", "FastAPI", "PostgreSQL", "Redis", "Twilio"],
    fact: "The AI text features share one failover layer, configured in the database: Claude Haiku is tried first, with GPT-4o Mini as the fallback.",
    image: {
      src: projectCis,
      alt: "Compass landing page: an enterprise AI support platform with a call waveform and sentiment analysis card",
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
      "Local dashboard that shows every Claude Code session and lets you approve its requests from your phone.",
    badge: "Personal tool",
    role: ROLE,
    technologies: ["Node.js", "TypeScript", "Server-Sent Events", "systemd", "Claude Agent SDK"],
    fact: "If the dashboard is down or slow, the permission hooks step aside: Claude Code shows its normal terminal prompt and nothing is approved automatically.",
    image: {
      src: projectClaudeControlCenter,
      alt: "Claude Control Center landing page: a session dashboard with a permission request on a phone",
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
      "Human resource management for employees, attendance, leave, projects and tickets.",
    badge: "Freelance project",
    role: ROLE,
    technologies: ["NestJS", "Prisma", "PostgreSQL", "React", "TypeScript"],
    fact: "Leave is credited by a monthly scheduled job with year-end carry-forward, and requests move through a role-based approval chain with an audit trail.",
    image: {
      src: projectGatigrid,
      alt: "GatiGrid HRMS landing page headline: run your whole workforce from one place",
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
      "A learning system for building good roadmaps: a map of topics, notes, practice and an optional AI study layer.",
    badge: "Personal / learning project",
    role: ROLE,
    technologies: ["Next.js", "Fastify", "Prisma", "PostgreSQL", "TypeScript"],
    fact: "Adding a prerequisite that would create a loop is rejected, and AI-suggested topics and links wait for your approval before they are saved.",
    image: {
      src: projectWaypoint,
      alt: "Waypoint landing page headline: there is no finish line, just what is next",
      width: 1280,
      height: 720,
    },
    links: { landing: "/projects/waypoint/landing-html/index.html", source: "", demo: "" },
  },
];
