import { cn } from "@/lib/utils";

/** The decorative "End of sheet" rule that closes a page. */
export function SheetEnd({ className }: { className?: string }) {
  return (
    <p
      aria-hidden="true"
      className={cn(
        "label-mono mx-auto flex w-full items-center gap-4 px-6 py-4 text-tertiary-foreground md:px-12",
        className,
      )}
    >
      <span className="h-px flex-1 bg-line-soft" />
      <span>End of sheet</span>
      <span className="h-px flex-1 bg-line-soft" />
    </p>
  );
}
