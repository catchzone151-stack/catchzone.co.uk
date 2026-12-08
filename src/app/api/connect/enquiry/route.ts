import { NextResponse } from "next/server";
import { formatGBP, offerById } from "@/data/pricing";
import {
  BUSINESS_TYPE_MAX,
  BUDGET_LABELS,
  CONTACT_PREFERENCES,
  LEAD_LIMITS,
  MAX_RECOMMENDED,
  PAGE_RE,
  PHONE_RE,
  TIMESCALE_OPTIONS,
  MAX_CONTEXT_ITEMS,
  enquiryServiceLabel,
  featureLabel,
  isFeatureId,
  isLeadTopic,
  isOfferId,
  isProblemId,
  problemLabel,
} from "@/lib/connect/leads";
import { buildConnectEnquiryEmail, type ConnectEnquiry } from "@/lib/email/connectEnquiryEmail";
import { EMAIL_RE, cleanLine, clientIp, createRateLimiter, deliverToInbox, formRequestGuard } from "@/lib/email/inboxDelivery";
import { compareSchoolHrPlans, parseHeadcount } from "@/lib/schoolHrPricing";

/**
 * CatchZone Connect enquiries → the CatchZone inbox via Resend, through the
 * shared delivery path in `src/lib/email/inboxDelivery.ts`: fixed recipient,
 * visitor Reply-To, Idempotency-Key (duplicate protection), success reported
 * only once Resend accepts the email. Every value is re-validated here;
 * nothing is stored and no conversation transcript is sent.
 */

export const dynamic = "force-dynamic";

const TIMESCALES = new Map<string, string>(TIMESCALE_OPTIONS.map((o) => [o.id, o.label]));
const PREFERENCES = new Map<string, string>(CONTACT_PREFERENCES.map((o) => [o.id, o.label]));
const isRateLimited = createRateLimiter(10 * 60 * 1000, 5);
const MAX_BODY_BYTES = 32 * 1024;

function fail(reason: string, status: number) {
  return NextResponse.json({ ok: false, reason }, { status });
}

/** Whitelisted label for the enquiry's subject; a combination must be an approved pair. */
function serviceLabel(topic: unknown, combination: unknown): string | null {
  if (!isLeadTopic(topic)) return null;
  const ids = Array.isArray(combination) ? combination.filter((id): id is string => typeof id === "string").slice(0, 2) : undefined;
  return enquiryServiceLabel(topic, ids);
}

/** Whitelisted labels from an array of ids (unknown values are dropped). */
function labels<T extends string>(value: unknown, is: (v: unknown) => v is T, label: (id: T) => string): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter(is))].slice(0, MAX_CONTEXT_ITEMS).map(label);
}

const PLAN_LABELS = new Map([
  ["essentials", "School HR Essentials"],
  ["standard", "School HR Standard"],
]);

export async function POST(request: Request) {
  const blocked = formRequestGuard(request);
  if (blocked) return blocked;
  if (isRateLimited(clientIp(request))) return fail("rate_limited", 429);

  // A genuine enquiry is a few kilobytes; refuse oversized bodies before parsing them.
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return fail("too_large", 413);
  let raw: Record<string, unknown>;
  try {
    const body = await request.text();
    if (body.length > MAX_BODY_BYTES) return fail("too_large", 413);
    raw = JSON.parse(body);
  } catch {
    return fail("invalid_body", 400);
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fail("invalid_body", 400);

  // Honeypot (same autofill-safe name as the other forms): accept silently, never send.
  if (raw.cz_hp) return NextResponse.json({ ok: true });

  const service = serviceLabel(raw.topic, raw.combination);
  const phone = cleanLine(raw.phone, LEAD_LIMITS.phone);
  const page = cleanLine(raw.page, LEAD_LIMITS.page);
  const preference = typeof raw.contactPreference === "string" ? (PREFERENCES.get(raw.contactPreference) ?? "") : "Email";
  const recommended = Array.isArray(raw.recommended)
    ? [...new Set(raw.recommended.filter(isOfferId))].slice(0, MAX_RECOMMENDED).map((id) => offerById(id)!.name)
    : [];

  // School headcount: only meaningful for School HR; validated with the shared parser.
  let staff: number | null = null;
  if (raw.staff !== undefined && raw.staff !== null && raw.staff !== "") {
    const parsed = parseHeadcount(typeof raw.staff === "string" ? raw.staff.slice(0, 12) : raw.staff);
    if (!parsed.ok) return fail("invalid_staff", 400);
    staff = raw.topic === "school-hr" ? parsed.value : null;
  }
  const plans = staff ? compareSchoolHrPlans(staff) : [];
  const estimate = plans.length
    ? `${plans.map((q) => `${q.plan.name} ${formatGBP(q.annual)} a year${q.minimumApplies ? " (minimum fee)" : ""}`).join(" · ")} + onboarding from ${formatGBP(plans[0]!.onboardingFrom)}`
    : "";

  const enquiry: ConnectEnquiry = {
    service: service ?? "",
    recommended,
    name: cleanLine(raw.name, LEAD_LIMITS.name),
    organisation: cleanLine(raw.organisation, LEAD_LIMITS.organisation),
    email: cleanLine(raw.email, LEAD_LIMITS.email),
    phone,
    contactPreference: preference,
    message: typeof raw.message === "string" ? raw.message.trim().slice(0, LEAD_LIMITS.message) : "",
    timescale: typeof raw.timescale === "string" ? (TIMESCALES.get(raw.timescale) ?? "") : "",
    budget: typeof raw.budget === "string" ? (BUDGET_LABELS.get(raw.budget) ?? "") : "",
    staff,
    estimate,
    plan: raw.topic === "school-hr" && typeof raw.plan === "string" ? (PLAN_LABELS.get(raw.plan) ?? "") : "",
    businessType: cleanLine(raw.businessType, BUSINESS_TYPE_MAX),
    features: labels(raw.features, isFeatureId, featureLabel),
    problems: labels(raw.problems, isProblemId, problemLabel),
    page: PAGE_RE.test(page) ? page : "",
  };

  // Minimal required fields: name and email (and a phone number to be phoned). Requirements are
  // optional when a service is chosen — the selected service is the context — but needed for "general".
  if (!service || !enquiry.name || !EMAIL_RE.test(enquiry.email) || !preference || (raw.topic === "general" && !enquiry.message)) {
    return fail("missing_fields", 400);
  }
  if (phone && !PHONE_RE.test(phone)) return fail("invalid_phone", 400);
  if (preference === "Phone" && !phone) return fail("phone_required", 400);

  const email = buildConnectEnquiryEmail(enquiry, new Date());
  const result = await deliverToInbox({
    tag: "connect-enquiry",
    defaultFrom: "CatchZone Website <brief@catchzone.co.uk>",
    idempotencyPrefix: "connect-enquiry",
    submissionId: raw.submissionId,
    replyTo: enquiry.email,
    ...email,
  });
  return result.ok ? NextResponse.json({ ok: true }) : fail(result.reason, result.status);
}
