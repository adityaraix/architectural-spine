import { forwardRef } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "accent";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-none font-medium tracking-[0.04em] uppercase transition-[opacity,background-color,color,transform,box-shadow] duration-200 ease-[var(--ease-arch)] focus-visible:outline-2 focus-visible:outline-offset-4 group relative";

const variants: Record<Variant, string> = {
  primary: "bg-foreground text-background hover:opacity-90 hover:shadow-lg active:scale-95",
  secondary:
    "border border-foreground/60 text-foreground hover:border-accent hover:bg-surface-hover hover:text-accent hover:shadow-md active:scale-95",
  ghost:
    "border border-hairline text-secondary-foreground hover:text-accent hover:border-accent hover:shadow-sm active:scale-95",
  accent:
    "bg-accent-strong text-white hover:shadow-xl hover:shadow-accent-glow active:scale-95 focus-visible:outline-accent",
};

const sizes: Record<Size, string> = {
  sm: "h-11 px-4 text-[12px]",
  md: "h-11 px-6 text-[14px]",
  lg: "h-12 px-8 text-[14px]",
};

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  href?: string;
  external?: boolean;
  arrow?: boolean;
}

export const ActionButton = forwardRef<HTMLButtonElement, Props>(function ActionButton(
  { variant = "primary", size = "md", href, external, arrow = true, className, children, ...props },
  ref,
) {
  const classes = cn(base, variants[variant], sizes[size], className);
  const content = (
    <>
      {children}
      {arrow && (
        <span
          aria-hidden="true"
          className="inline-flex transition-transform duration-200 ease-[var(--ease-arch)]"
        >
          {external ? "↗" : "→"}
        </span>
      )}
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        className={classes}
        {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
      >
        {content}
      </a>
    );
  }

  return (
    <button ref={ref} className={classes} {...props}>
      {content}
    </button>
  );
});
