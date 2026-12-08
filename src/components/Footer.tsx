import { ContactLinks } from "@/components/ContactLinks";

export function Footer() {
  return (
    <footer className="border-t border-hairline">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between md:px-8">
        <div>
          <ContactLinks inline />
          <p className="label-mono mt-4 text-secondary-foreground">
            © {new Date().getFullYear()} Aditya Rai. All rights reserved.
          </p>
        </div>
        <a
          href="#top"
          className="label-mono inline-flex min-h-11 items-center justify-center gap-2 self-start border border-line-mid px-5 text-foreground transition-colors hover:border-accent hover:text-accent-text md:self-auto"
        >
          <span aria-hidden="true">↑</span> Back to top
        </a>
      </div>
      <div className="border-t border-hairline">
        <p
          aria-hidden="true"
          className="label-mono mx-auto flex max-w-[1200px] items-center gap-4 px-4 py-4 text-tertiary-foreground md:px-8"
        >
          <span className="h-px flex-1 bg-line-soft" />
          <span>End of sheet</span>
          <span className="h-px flex-1 bg-line-soft" />
        </p>
      </div>
    </footer>
  );
}
