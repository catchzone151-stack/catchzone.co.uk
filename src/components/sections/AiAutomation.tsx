import Link from "next/link";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { AtmosphereLayer } from "@/components/ui/AtmosphereLayer";
import { Reveal } from "@/components/ui/Reveal";
import { FlowDiagram } from "@/components/ai/FlowDiagram";
import { AiGlyph, type AiGlyphId } from "@/components/ai/AiGlyph";
import { formatPrice, offerById } from "@/data/pricing";

const SERVICES: { title: string; body: string; href: string; glyph: AiGlyphId }[] = [
  {
    title: "AI Website Assistants",
    body: "Answers customer questions from your approved information — including outside office hours — and sends enquiries to your inbox.",
    href: "/services/ai-assistants",
    glyph: "assistant",
  },
  {
    title: "AI Receptionists",
    body: "Answers calls, takes messages and forwards urgent calls — so a missed call stops becoming missed work.",
    href: "/services/ai-receptionists",
    glyph: "receptionist",
  },
  {
    title: "Digital Concierge",
    body: "Guides visitors to the right service, explains prices and captures the enquiry — like CatchZone Connect.",
    href: "/services/digital-concierge",
    glyph: "concierge",
  },
  {
    title: "Business Automation",
    body: "Enquiries into your spreadsheet or CRM, instant replies, reminders and follow-ups — without copying and pasting.",
    href: "/services/ai-automation#business-automation",
    glyph: "automation",
  },
];

/**
 * 05 — AI & Business Automation, the lead service after the cinematic
 * journey. A light HTML/CSS flow diagram (no extra WebGL) and four routes
 * into the AI pages; only two entry prices, so the homepage stays restrained.
 */
export function AiAutomation() {
  const review = offerById("automation-review")!;
  const assistant = offerById("ai-assistant")!;

  return (
    <section id="ai-automation" className="relative overflow-x-clip bg-void pb-24 pt-10 md:pb-32 md:pt-16">
      <AtmosphereLayer tone="cyan" />
      {/* feathers the hand-off from the journey's final scene */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-void via-void/70 to-transparent"
        aria-hidden="true"
      />
      <div className="shell relative z-10">
        <div className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-12">
          <SectionHeading
            index="05"
            eyebrow="AI & Business Automation"
            title="Help more customers. Automate the busywork."
            description="Website assistants, telephone receptionists, digital concierges and automated workflows — set up around your business, your information and your rules."
          />
          <Reveal delay={0.08}>
            <FlowDiagram
              inputs={["Website visitor", "Phone call", "Web form", "Email"]}
              outputs={["Question answered", "Enquiry captured", "Appointment requested", "Logged in your tools"]}
              core="Your rules & approved information"
              coreNote="Hands over to your team when it should"
              label="Requests from your website, phone, forms and email pass through your rules and approved information, then are answered, captured, booked or logged in your tools."
            />
          </Reveal>
        </div>

        <ul className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 0.05} className="flex">
              <Link
                href={s.href}
                className="group flex flex-1 flex-col rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-accent-cyan/40"
              >
                <AiGlyph id={s.glyph} className="h-8 w-8 text-accent-cyan" />
                <h3 className="mt-5 font-display text-lg font-bold text-ink">{s.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">{s.body}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-accent-cyan">
                  Explore
                  <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                </span>
              </Link>
            </Reveal>
          ))}
        </ul>

        <Reveal className="mt-10 flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-6 md:flex-row md:items-center md:justify-between md:p-7">
          <p className="max-w-2xl text-sm leading-relaxed text-ink-muted md:text-base">
            <span className="font-semibold text-ink">Not sure where to start?</span> A {review.name} is{" "}
            <span className="font-semibold text-ink">{formatPrice(review.price)}</span> — a written plan of what’s worth
            automating, simplest first. AI website assistants start {formatPrice(assistant.price).toLowerCase()}.
          </p>
          <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href="/services/ai-automation"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-void transition-colors hover:bg-accent-cyan"
            >
              Explore AI & Automation <span aria-hidden="true">→</span>
            </Link>
            <Link href="/pricing#ai-automation" className="inline-flex items-center gap-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink">
              See pricing <span aria-hidden="true">→</span>
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
