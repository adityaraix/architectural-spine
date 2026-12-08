import { contactConfig } from "@/data/contact";
import { SHEETS, SHEET_TOTAL } from "@/data/navigation";
import { ContactForm } from "@/components/ContactForm";
import { ContactLinks } from "@/components/ContactLinks";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";

export function CTASection() {
  // With no endpoint the form is hidden entirely: no dead form, only the direct links.
  const hasForm = contactConfig.formEndpoint !== "";

  return (
    <section id="contact" aria-labelledby="contact-heading" className="py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-4 md:px-8">
        <SectionHeading
          id="contact-heading"
          label="Contact"
          sheet={SHEETS.contact}
          total={SHEET_TOTAL}
        />
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[45%_1fr] lg:gap-16">
          <div>
            <Reveal axis="y">
              <p className="text-[24px] leading-[1.2] md:text-[32px]">
                Have a problem worth building?
              </p>
            </Reveal>
            <Reveal axis="y" delayIndex={1}>
              <p className="mt-6 max-w-[440px] text-[15px] text-secondary-foreground md:text-[16px]">
                A product idea, internal tool, AI workflow, automation or web application. Tell me
                what you are building and I will reply.
              </p>
            </Reveal>
            <Reveal axis="y" delayIndex={2}>
              {!hasForm && (
                <p className="mt-8 text-[16px] text-foreground">
                  Prefer email? Write to me directly.
                </p>
              )}
              <ContactLinks className={hasForm ? "mt-8" : "mt-3"} />
            </Reveal>
          </div>
          {hasForm && (
            <Reveal axis="y" delayIndex={1}>
              <ContactForm />
            </Reveal>
          )}
        </div>
      </div>
    </section>
  );
}
