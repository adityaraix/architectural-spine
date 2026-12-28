interface Props {
  label: string;
  id?: string;
  /** Large display title. When given, it is the h2 and the sheet label sits above it. */
  title?: string;
  sheet?: string;
  total?: string;
}

export function SectionHeading({ label, id, title, sheet, total }: Props) {
  const tag = sheet ? `Sheet ${sheet}: ${label}` : label;
  return (
    <div className="border-t border-hairline pt-6">
      <div className="flex items-center justify-between gap-4">
        <p className="label-mono flex items-center gap-3 text-secondary-foreground">
          <span aria-hidden="true" className="size-2 rotate-45 bg-accent" />
          {title ? tag : <span id={id}>{tag}</span>}
        </p>
        {sheet && total && (
          <span aria-hidden="true" className="label-mono text-tertiary-foreground">
            {sheet} / {total}
          </span>
        )}
      </div>
      {title && (
        <h2 id={id} className="display-section mt-5 max-w-[820px]">
          {title}
        </h2>
      )}
    </div>
  );
}
