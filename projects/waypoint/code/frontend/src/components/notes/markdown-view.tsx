'use client';

import Link from 'next/link';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { linkifyWikiLinks, type ConceptRef } from '@/lib/wikilinks';
import { ChordBlock } from '@/components/tools/chord-diagram';
import { BlockProvider } from '@/components/blocks/block-context';
import { BlockView } from '@/components/blocks/block-view';
import { MermaidDiagram } from './mermaid-diagram';

const components: Components = {
  a({ href = '', children }) {
    if (href.startsWith('concept:')) {
      return (
        <Link href={`/map/${href.slice('concept:'.length)}`} className="rounded bg-accent/10 px-1 text-accent no-underline hover:underline">
          {children}
        </Link>
      );
    }
    if (href.startsWith('unresolved:')) {
      return (
        <span
          title="No concept with this name yet"
          className="rounded border border-dashed border-border px-1 text-muted-fg"
        >
          {children}
        </span>
      );
    }
    const external = /^https?:\/\//i.test(href);
    return (
      <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="text-accent underline">
        {children}
      </a>
    );
  },
  code({ className, children }) {
    const language = /language-(\w+)/.exec(className ?? '')?.[1];
    const text = String(children).replace(/\n$/, '');
    if (language === 'mermaid') return <MermaidDiagram source={text} />;
    if (language === 'chord') return <ChordBlock source={text} />;
    if (language === 'flow' || language === 'table') return <BlockView language={language} source={text} />;
    // Block code arrives with a language class or a newline; bare inline code has neither.
    if (language || text.includes('\n')) return <code className="block overflow-x-auto whitespace-pre">{text}</code>;
    return <code className="rounded bg-muted px-1 py-0.5 text-[0.9em]">{children}</code>;
  },
  pre({ children }) {
    // Mermaid renders its own container; don't wrap diagrams in a code box.
    const child = Array.isArray(children) ? children[0] : children;
    const isMermaid =
      typeof child === 'object' && child !== null && 'props' in child && /language-(mermaid|chord|flow|table)/.test((child as { props: { className?: string } }).props.className ?? '');
    if (isMermaid) return <>{children}</>;
    return <pre className="overflow-x-auto rounded-md bg-muted p-3 text-sm">{children}</pre>;
  },
};

/**
 * Read-only rendering of a note: GitHub-flavoured markdown, [[concept]]
 * links, Mermaid diagrams. Raw HTML in the note is not rendered
 * (react-markdown's default), so a pasted <script> stays inert text.
 */
export function MarkdownView({
  markdown,
  concepts,
}: {
  markdown: string;
  concepts: ConceptRef[];
}) {
  if (!markdown.trim()) return <p className="text-sm text-muted-fg">Nothing written yet.</p>;

  return (
    <div className="space-y-3 text-sm leading-relaxed text-fg [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-fg [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:font-semibold [&_hr]:border-border [&_li]:ml-5 [&_ol]:list-decimal [&_table]:w-full [&_td]:border [&_td]:border-border [&_td]:p-1.5 [&_th]:border [&_th]:border-border [&_th]:p-1.5 [&_th]:text-left [&_ul]:list-disc">
      <BlockProvider value={concepts}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={components}
          urlTransform={(url) => (/^(concept|unresolved):/.test(url) ? url : defaultUrl(url))}
        >
          {linkifyWikiLinks(markdown, concepts)}
        </ReactMarkdown>
      </BlockProvider>
    </div>
  );
}

/** Same allow-list react-markdown uses by default: http(s), mailto, relative. Everything else (javascript:, data:) is dropped. */
function defaultUrl(url: string): string {
  return /^(https?:|mailto:|tel:|\/|#|\.)/i.test(url) || !/^[a-z][a-z0-9+.-]*:/i.test(url) ? url : '';
}
