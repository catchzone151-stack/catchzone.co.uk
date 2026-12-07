/**
 * CatchZone Voice — commercial routes in (see docs/CATCHZONE_VOICE.md).
 *
 * Voice is sold by tailored quotation only: no public price list, no named
 * clients, no claimed deployments. Enquiry intents are shared by the contact
 * form, the API route and the notification email.
 */
import { LANGUAGE_COUNT } from "@/data/voice/languages";

export type VoiceEnquiryIntent = "demonstration" | "quote" | "pilot" | "integration" | "requirements";

export const VOICE_INTENTS: { id: VoiceEnquiryIntent; label: string; request: string }[] = [
  { id: "demonstration", label: "Book a demonstration", request: "Private demonstration request" },
  { id: "quote", label: "Request a tailored quotation", request: "Tailored quotation request" },
  { id: "pilot", label: "Discuss a paid business pilot", request: "Paid pilot enquiry" },
  { id: "integration", label: "Request an integration assessment", request: "Integration assessment request" },
  { id: "requirements", label: "Discuss our requirements", request: "Business enquiry" },
];

export const VOICE_INTENT_IDS = VOICE_INTENTS.map((i) => i.id);

export const isVoiceIntent = (value: unknown): value is VoiceEnquiryIntent =>
  typeof value === "string" && (VOICE_INTENT_IDS as string[]).includes(value);

export const voiceIntentRequest = (id: VoiceEnquiryIntent) => VOICE_INTENTS.find((i) => i.id === id)!.request;

export type VoiceStartOption =
  | { id: string; title: string; body: string; cta: string; intent: VoiceEnquiryIntent }
  | { id: string; title: string; body: string; cta: string; href: string };

/** Ways for a business to start with CatchZone Voice (business page and printable overview). */
export const VOICE_START_OPTIONS: VoiceStartOption[] = [
  {
    id: "demonstration",
    title: "Live demonstration",
    body: "A guided, two-person adviser and customer conversation in your languages and typical scenarios.",
    cta: "Book a demonstration",
    intent: "demonstration",
  },
  {
    id: "pilot",
    title: "Paid business pilot",
    body: "A scoped, paid pilot with a small group of your advisers, your languages and your call types — with success measures agreed before it starts.",
    cta: "Discuss a pilot",
    intent: "pilot",
  },
  {
    id: "quote",
    title: "Tailored quotation",
    body: "Pricing follows your languages, conversation volumes, integration route and support needs, so every quotation is tailored to your operation.",
    cta: "Request a quotation",
    intent: "quote",
  },
  {
    id: "integration",
    title: "Contact-centre integration assessment",
    body: "A review of your telephony or contact-centre platform, audio routing, data and security requirements before anything is built.",
    cta: "Request an assessment",
    intent: "integration",
  },
  {
    id: "languages",
    title: "Supported languages",
    body: `${LANGUAGE_COUNT} languages for recognition, translation and spoken output — translate between any two of them.`,
    cta: "See all languages",
    href: "/voice/languages",
  },
  {
    id: "overview",
    title: "Downloadable overview",
    body: "A printable summary of CatchZone Voice for colleagues, IT and procurement — save it as a PDF.",
    cta: "Open the overview",
    href: "/voice/overview",
  },
];

/** Plain statement of how Voice is priced (no public prices). */
export const VOICE_PRICING_NOTE =
  "CatchZone Voice is priced by tailored quotation — there is no public price list — because the cost depends on your languages, conversation volumes, integration route and support requirements.";
