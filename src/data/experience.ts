export interface ProjectEntry {
  /** Generic display name. Never a client, internal system or product name. */
  name: string;
  /** What was built, in general terms. No clients, data or confidential detail. */
  text: string;
  /** Optional: the tools used. */
  stack?: string[];
  /**
   * Optional measurable outcome. Hidden when empty.
   * TODO(Aditya): add only results that are true and that you can share.
   */
  impact?: string;
}

export interface Role {
  id: string;
  title: string;
  start: string;
  end: string;
  /** Revision tag shown in the revision-log presentation, e.g. "REV B". */
  rev: string;
  projects: ProjectEntry[];
}

export interface Company {
  id: string;
  name: string;
  /** Newest role first. */
  roles: Role[];
}

export const experience: Company[] = [
  {
    id: "signity",
    name: "Signity Software Solutions",
    roles: [
      {
        id: "signity-engineer",
        title: "Software Engineer",
        start: "Feb 2026",
        end: "Present",
        rev: "REV B",
        projects: [
          {
            name: "Generative Media Platform",
            text: "Built the platform from scratch, including the core application and image generation.",
            impact: "",
          },
          {
            name: "Spatial Design Tool",
            text: "Built an interactive 3D modelling interface and started a heuristic generator that turns input layouts into structured spatial representations.",
            impact: "",
          },
          {
            name: "Financial Review Dashboard",
            text: "Built frontend features, backend APIs and database queries, with a focus on performance, reliability and data access.",
            stack: ["Next.js", "TypeScript", "Python", "FastAPI"],
            impact: "",
          },
        ],
      },
      {
        id: "signity-trainee",
        title: "Software Engineering Trainee",
        start: "Nov 2025",
        end: "Jan 2026",
        rev: "REV A",
        projects: [
          {
            name: "Engineering Calculation Web App",
            text: "Worked with a senior engineer to move existing calculation workflows into a web application, with input validation.",
            impact: "",
          },
        ],
      },
    ],
  },
];
