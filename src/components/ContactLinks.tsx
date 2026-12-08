import { contactLinks } from "@/data/contact";
import { cn } from "@/lib/utils";

/** Plain, always-visible contact links. Independent of whether the form is connected. */
export function ContactLinks({ className, inline }: { className?: string; inline?: boolean }) {
  return (
    <ul className={cn(inline ? "flex flex-wrap gap-x-6 gap-y-1" : "space-y-1", className)}>
      {contactLinks.map((link) => (
        <li key={link.id}>
          <a
            href={link.url}
            {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="label-mono inline-flex min-h-11 items-center gap-2 break-all text-foreground underline-offset-4 hover:text-accent-text hover:underline"
          >
            {link.label}
            <span aria-hidden="true">{link.external ? "↗" : "→"}</span>
            {link.external && <span className="sr-only"> (opens in a new tab)</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}
