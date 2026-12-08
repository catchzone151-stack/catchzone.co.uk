import type { Metadata } from "next";
import { OverviewList, OverviewSection, OverviewSheet } from "@/components/print/OverviewSheet";
import { LANGUAGE_COUNT } from "@/data/voice/languages";
import { VOICE_PRICING_NOTE, VOICE_START_OPTIONS } from "@/data/voice/commercial";
import { pageMetadata } from "@/lib/seo";
import { VAT_STATEMENT } from "@/data/pricing";

/** A printable copy of the Voice business information — not a separate landing page. */
export const metadata: Metadata = pageMetadata({
  title: "CatchZone Voice — Printable Overview | CatchZone",
  description:
    "A printable overview of CatchZone Voice: real-time voice translation for customer service teams, supported languages, integration routes, pilots and quotations.",
  path: "/voice/overview",
  noindex: true,
  image: { url: "/og/catchzone-voice.png", width: 1200, height: 630, alt: "CatchZone Voice" },
});

export default function VoiceOverviewPage() {
  return (
    <OverviewSheet
      backHref="/voice/business"
      backLabel="Back to CatchZone Voice for business"
      logo={{ src: "/brand/voice/catchzone-voice-logo-light.svg", width: 1878, height: 374, alt: "CatchZone Voice" }}
      title="Your advisers. Any supported language. One conversation."
      subtitle="Real-time voice translation that helps customer service advisers understand callers and be understood — so customers can be supported in their preferred language."
      updated="December 2026"
    >
      <OverviewSection title="How it works">
        <p className="text-ink">
          Each person speaks normally in their own language. Speech is recognised as it is spoken, translated into the
          other person’s language, then read aloud and shown as a caption on both sides. Recognition, translation and
          speech output are separate stages, so the overall delay depends on the phrase, the languages and the network.
        </p>
      </OverviewSection>

      <OverviewSection title="At a glance">
        <OverviewList
          columns={2}
          items={[
            `${LANGUAGE_COUNT} supported languages — translate between any two`,
            "Two-way conversation with voice and captions",
            "Business terminology where it has been configured",
            "Integration assessed per client",
          ]}
        />
      </OverviewSection>

      <OverviewSection title="Who it is for">
        <OverviewList
          columns={2}
          items={[
            "Contact centres",
            "International travel support",
            "Booking and reservations",
            "Hospitality support",
            "Other teams taking multilingual voice enquiries",
          ]}
        />
      </OverviewSection>

      <OverviewSection title="Integration routes">
        <OverviewList
          items={[
            "Browser-based conversations: advisers and customers use CatchZone Voice in a web browser — the most direct route, suited to evaluation.",
            "Integration with your communication systems: customer-specific work that may use approved APIs, embedded interfaces or supported audio routing, always after a technical assessment. There is no universal plug-in for every telephony system.",
          ]}
        />
      </OverviewSection>

      <OverviewSection title="Ways to start">
        <ul className="grid gap-3 sm:grid-cols-2">
          {VOICE_START_OPTIONS.filter((o) => o.id !== "overview").map((o) => (
            <li key={o.id} className="print-avoid-break rounded-xl border border-line p-4">
              <p className="font-semibold text-ink">{o.title}</p>
              <p className="mt-1">{o.body}</p>
            </li>
          ))}
        </ul>
      </OverviewSection>

      <OverviewSection title="Pricing">
        <p className="text-ink">{VOICE_PRICING_NOTE}</p>
      </OverviewSection>

      <OverviewSection title="Data and accuracy">
        <OverviewList
          items={[
            "Data handling, retention and processing region for a business deployment are agreed during the technical assessment and documented before go-live.",
            "Accuracy varies with language, accent, audio quality and subject matter — we recommend testing your key languages in a demonstration.",
            "A good-quality headset with a microphone is strongly recommended for advisers.",
          ]}
        />
      </OverviewSection>

      <OverviewSection title="Next steps">
        <p className="text-ink">
          Book a demonstration, request a quotation or discuss a pilot at catchzone.co.uk/voice/business, or email
          info@catchzone.co.uk.
        </p>
        <p className="mt-2">{VAT_STATEMENT}</p>
      </OverviewSection>
    </OverviewSheet>
  );
}
