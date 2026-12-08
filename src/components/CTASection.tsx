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
    <section id="contact" aria-labelledby="contact-heading" className="screen screen-last">
      <div className="mx-auto w-full max-w-[1120px] px-6 md:px-12">
        <SectionHeading
          id="contact-heading"
          label="Contact"
          title="Start a conversation"
          sheet={SHEETS.contact}
          total={SHEET_TOTAL}
        />
        <div className="reg-marks mt-8 grid grid-cols-1 gap-8 border border-hairline bg-surface p-6 md:p-10 lg:grid-cols-[1fr_1fr] lg:gap-16">
          <div>
            <Reveal axis="y">
              <p className="text-[24px] leading-[1.15] tracking-[-0.02em] md:text-[32px]">
                Have a problem worth building?
              </p>
            </Reveal>
            <Reveal axis="y" delayIndex={1}>
              <p className="mt-5 max-w-[440px] text-[15px] text-secondary-foreground md:text-[16px]">
                A product idea, internal tool, AI workflow, automation or web application. Tell me
                what you are building and I will reply.
              </p>
            </Reveal>
            {hasForm && (
              <Reveal axis="y" delayIndex={2}>
                <ContactLinks className="mt-6" />
              </Reveal>
            )}
          </div>
          {hasForm ? (
            <Reveal axis="y" delayIndex={1}>
              <ContactForm />
            </Reveal>
          ) : (
            <Reveal axis="y" delayIndex={2}>
              <div className="border-t border-hairline pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
                <p className="text-[18px] text-foreground">Prefer email? Write to me directly.</p>
                <ContactLinks className="mt-4" />
              </div>
            </Reveal>
          )}
        </div>
      </div>
    </section>
  );
}
