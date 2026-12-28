import { ContactLinks } from "@/components/contact/ContactLinks";
import { SheetEnd } from "@/components/shared/SheetEnd";

export function Footer() {
  return (
    <footer className="border-t border-hairline">
      <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-6 px-6 py-8 md:flex-row md:items-center md:justify-between md:px-12">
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
        <SheetEnd className="max-w-[1120px]" />
      </div>
    </footer>
  );
}
