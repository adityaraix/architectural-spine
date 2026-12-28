import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { DraftingBackground } from "@/components/layout/DraftingBackground";
import { Block, List, Paragraphs, Todo } from "@/components/case-study/blocks";
import { publicItems, SHOW_TODOS } from "@/components/case-study/todos";
import { Diagram } from "@/components/case-study/Diagram";
import { SheetEnd } from "@/components/shared/SheetEnd";
import { SkipLink } from "@/components/shared/SkipLink";
import { textLinkClass } from "@/components/shared/styles";
import { ProjectLinks } from "@/components/work/ProjectLinks";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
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
      title: study ? `${study.title}: case study, Aditya Rai` : "Case study, Aditya Rai",
      description: study?.summary ?? "A project case study by Aditya Rai.",
      path: `/case-studies/${params.slug}`,
      type: "article",
    });
    return { meta, links };
  },
  component: CaseStudyPage,
});

function CaseStudyPage() {
  const { study } = Route.useLoaderData() as { study: CaseStudy };
  const project = projects.find((p) => p.caseStudy === study.slug);
  const others = caseStudies.filter((c) => c.slug !== study.slug);

  return (
    <div id="top" className="min-h-screen bg-background text-foreground">
      <SkipLink />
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
            {project && <span>Role: {project.role}</span>}
          </p>
          <h1 className="mt-4 max-w-[860px] text-[32px] leading-[1.15] md:text-[44px]">
            {study.title}
          </h1>
          <p className="mt-6 max-w-[720px] text-[18px] leading-[1.45] text-secondary-foreground md:text-[22px]">
            {study.summary}
          </p>
          {project && <ProjectLinks project={project} className="mt-6 flex flex-wrap gap-x-6" />}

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
                  {SHOW_TODOS && d.todo && <Todo>{d.todo}</Todo>}
                </li>
              ))}
            </ol>
          </Block>
          {publicItems(study.differently).length > 0 && (
            <Block label="What I'd do differently" id="differently">
              <List items={study.differently} />
            </Block>
          )}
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
                    className={textLinkClass}
                  >
                    Next: {o.title} <span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
              <li>
                <a href={contactLinks[0]?.url} className={textLinkClass}>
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
        <SheetEnd className="max-w-[1200px] border-t border-hairline md:px-8" />
      </div>
    </div>
  );
}
