export interface Capability {
  id: string;
  title: string;
  description: string;
  technologies?: string;
}

export const capabilities: Capability[] = [
  {
    id: "frontend",
    title: "Product UI & Frontend",
    description:
      "Accessible, responsive interfaces for real products: dashboards, forms, data-heavy screens.",
    technologies: "React • Next.js • TypeScript",
  },
  {
    id: "backend",
    title: "Backend Systems",
    description:
      "APIs, authentication, data modelling and database work that stays fast and clear.",
    technologies: "FastAPI • NestJS • PostgreSQL • Prisma",
  },
  {
    id: "ai",
    title: "Applied AI",
    description:
      "Practical AI features where they earn their place: voice and NLP, assistants and agents.",
    technologies: "Claude API • OpenAI API • Voice • NLP • Agents",
  },
  {
    id: "cloud",
    title: "Cloud & Deployment",
    description:
      "AWS and other services, chosen for the scale and cost of the project rather than by habit.",
    technologies: "AWS • Docker • CI/CD",
  },
];
