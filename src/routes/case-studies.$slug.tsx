import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { DraftingBackground } from "@/components/DraftingBackground";
import { Diagram } from "@/components/Diagram";
import { ThemeToggle } from "@/components/ThemeToggle";
import { caseStudies, getCaseStudy, type CaseStudy } from "@/data/caseStudies";
import { projects } from "@/data/projects";
import { contactLinks } from "@/data/contact";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/case-studies/$slug")({
  loader: ({ params }) => {
    const study = getCaseStudy(params.slug);
    if (!study) throw notFound();
    return { study };
  },
  head: ({ loaderData, params }) => {
    const study = loaderData?.study;
    const { meta, links } = pageHead({
      title: study ? `${study.title}: case study — Aditya Rai` : "Case study — Aditya Rai",
      description: study?.summary ?? "A project case study by Aditya Rai.",
      path: `/case-studies/${params.slug}`,
      type: "article",
    });
    return { meta, links };
  },
  component: CaseStudyPage,
});

/** Visible marker for text that still needs the author's input. */
function Todo({ children }: { children: string }) {
  return (
    <p className="label-mono mt-3 border border-dashed border-line-mid px-3 py-2 text-secondary-foreground">
      {children}
    </p>
  );
}

const isTodo = (t: string) => t.startsWith("TODO(Aditya)");

function Block({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="py-10 md:py-12">
      <h2 id={id} className="label-mono border-t border-hairline pt-6 text-secondary-foreground">
        {label}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Paragraphs({ items }: { items: string[] }) {
  return (
    <div className="max-w-[720px] space-y-4">
      {items.map((t) =>
        isTodo(t) ? (
          <Todo key={t}>{t}</Todo>
        ) : (
          <p key={t} className="text-[15px] leading-[1.7] text-secondary-foreground md:text-[17px]">
            {t}
          </p>
        ),
      )}
    </div>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="max-w-[720px] space-y-4">
      {items.map((t) =>
        isTodo(t) ? (
          <li key={t}>
            <Todo>{t}</Todo>
          </li>
        ) : (
          <li
            key={t}
            className="border-l border-line-mid pl-4 text-[15px] leading-[1.7] text-secondary-foreground md:text-[16px]"
          >
            {t}
          </li>
        ),
      )}
    </ul>
  );
}

function CaseStudyPage() {
  const { study } = Route.useLoaderData() as { study: CaseStudy };
  const project = projects.find((p) => p.caseStudy === study.slug);
  const others = caseStudies.filter((c) => c.slug !== study.slug);

  return (
    <div id="top" className="min-h-screen bg-background text-foreground">
      <DraftingBackground />
      <div className="relative z-10">
        <header className="border-b border-hairline">
          <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 md:px-8">
            <Link
              to="/"
              hash="work"
              className="label-mono inline-flex min-h-11 items-center gap-2 text-foreground hover:text-accent-text"
            >
              <span aria-hidden="true">←</span> Back to portfolio
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main id="main" className="mx-auto max-w-[1200px] px-4 pb-16 pt-12 md:px-8 md:pt-16">
          <p className="label-mono flex flex-wrap items-center gap-3 text-tertiary-foreground">
            <span>Case study</span>
            <span className="border border-hairline px-2 py-0.5 text-secondary-foreground">
              {study.badge}
            </span>
            <span>Role: Solo, design to deployment</span>
          </p>
          <h1 className="mt-4 max-w-[860px] text-[32px] leading-[1.15] md:text-[44px]">
            {study.title}
          </h1>
          <p className="mt-6 max-w-[720px] text-[18px] leading-[1.45] text-secondary-foreground md:text-[22px]">
            {study.summary}
          </p>
          {project && (
            <p className="mt-6 flex flex-wrap gap-x-6">
              <a
                href={project.links.landing}
                target="_blank"
                rel="noopener noreferrer"
                className="label-mono inline-flex min-h-11 items-center gap-2 text-foreground underline-offset-4 hover:text-accent-text hover:underline"
              >
                View landing page <span aria-hidden="true">↗</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              {project.links.source && (
                <a
                  href={project.links.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="label-mono inline-flex min-h-11 items-center gap-2 text-foreground underline-offset-4 hover:text-accent-text hover:underline"
                >
                  Source code <span aria-hidden="true">↗</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
              {project.links.demo && (
                <a
                  href={project.links.demo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="label-mono inline-flex min-h-11 items-center gap-2 text-foreground underline-offset-4 hover:text-accent-text hover:underline"
                >
                  Live demo <span aria-hidden="true">↗</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
            </p>
          )}

          <Block label="Problem" id="problem">
            <Paragraphs items={study.problem} />
          </Block>
          <Block label="What I built" id="built">
            <List items={study.built} />
          </Block>
          <Block label="Architecture" id="architecture">
            <Diagram spec={study.diagram} label={`${study.title} architecture diagram`} />
          </Block>
          <Block label="Key decisions and trade-offs" id="decisions">
            <ol className="grid gap-8 md:grid-cols-2">
              {study.decisions.map((d, i) => (
                <li key={d.title} className="reg-marks border border-hairline p-5">
                  <p className="label-mono text-tertiary-foreground">
                    Decision {String(i + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-2 text-[18px]">{d.title}</h3>
                  <p className="mt-3 text-[14px] leading-[1.7] text-secondary-foreground md:text-[15px]">
                    {d.body}
                  </p>
                  {d.todo && <Todo>{d.todo}</Todo>}
                </li>
              ))}
            </ol>
          </Block>
          <Block label="What I'd do differently" id="differently">
            <List items={study.differently} />
          </Block>
          <Block label="Stack" id="stack">
            <dl className="grid max-w-[900px] gap-6 md:grid-cols-3">
              {study.stack.map((g) => (
                <div key={g.group}>
                  <dt className="label-mono text-secondary-foreground">{g.group}</dt>
                  <dd className="mt-2 text-[14px] leading-[1.7] text-foreground">
                    {g.items.join(" · ")}
                  </dd>
                </div>
              ))}
            </dl>
            {study.notes?.map((n) => (
              <p key={n} className="label-mono mt-6 max-w-[720px] text-tertiary-foreground">
                {n}
              </p>
            ))}
          </Block>

          <nav aria-label="More" className="border-t border-hairline pt-8">
            <ul className="flex flex-wrap items-center gap-x-8 gap-y-2">
              {others.map((o) => (
                <li key={o.slug}>
                  <Link
                    to="/case-studies/$slug"
                    params={{ slug: o.slug }}
                    className="label-mono inline-flex min-h-11 items-center gap-2 text-foreground underline-offset-4 hover:text-accent-text hover:underline"
                  >
                    Next: {o.title} <span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href={contactLinks[0]?.url}
                  className="label-mono inline-flex min-h-11 items-center gap-2 text-foreground underline-offset-4 hover:text-accent-text hover:underline"
                >
                  Get in touch <span aria-hidden="true">→</span>
                </a>
              </li>
              <li>
                <a
                  href="#top"
                  className="label-mono inline-flex min-h-11 items-center gap-2 border border-line-mid px-4 text-foreground hover:border-accent hover:text-accent-text"
                >
                  <span aria-hidden="true">↑</span> Back to top
                </a>
              </li>
            </ul>
          </nav>
        </main>
        <p
          aria-hidden="true"
          className="label-mono mx-auto flex max-w-[1200px] items-center gap-4 border-t border-hairline px-4 py-4 text-tertiary-foreground md:px-8"
        >
          <span className="h-px flex-1 bg-line-soft" />
          <span>End of sheet</span>
          <span className="h-px flex-1 bg-line-soft" />
        </p>
      </div>
    </div>
  );
}
