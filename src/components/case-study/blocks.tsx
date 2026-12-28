import type { ReactNode } from "react";

import { isTodo, publicItems, SHOW_TODOS } from "./todos";

export function Todo({ children }: { children: string }) {
  if (!SHOW_TODOS) return null;
  return (
    <p className="label-mono mt-3 border border-dashed border-line-mid px-3 py-2 text-secondary-foreground">
      {children}
    </p>
  );
}

export function Block({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="py-10 md:py-12">
      <h2 id={id} className="label-mono border-t border-hairline pt-6 text-secondary-foreground">
        {label}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function Paragraphs({ items }: { items: string[] }) {
  return (
    <div className="max-w-[720px] space-y-4">
      {publicItems(items).map((t) =>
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

export function List({ items }: { items: string[] }) {
  return (
    <ul className="max-w-[720px] space-y-4">
      {publicItems(items).map((t) =>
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
