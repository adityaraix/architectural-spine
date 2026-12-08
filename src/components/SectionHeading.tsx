interface Props {
  label: string;
  id?: string;
  /** Sheet number, e.g. "02". Rendered as "SHEET 02: LABEL". */
  sheet?: string;
  total?: string;
}

export function SectionHeading({ label, id, sheet, total }: Props) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-t border-hairline pt-6">
      <h2 id={id} className="label-mono text-secondary-foreground">
        {sheet ? `Sheet ${sheet}: ${label}` : label}
      </h2>
      {sheet && total && (
        <span aria-hidden="true" className="label-mono text-tertiary-foreground">
          {sheet} / {total}
        </span>
      )}
    </div>
  );
}
