import { NextResponse } from "next/server";
import {
  clientIp,
  createRateLimiter,
  deliverToInbox,
  EMAIL_RE,
  escapeHtml,
  formRequestGuard,
} from "@/lib/email/inboxDelivery";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 8 * 1024;
const isRateLimited = createRateLimiter(10 * 60 * 1000, 5);

function response(body: { ok: boolean; reason?: string }, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

export async function POST(request: Request) {
  const blocked = formRequestGuard(request);
  if (blocked) return blocked;
  if (isRateLimited(clientIp(request))) return response({ ok: false, reason: "rate_limited" }, 429);

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) return response({ ok: false, reason: "too_large" }, 413);

  let raw: Record<string, unknown>;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) return response({ ok: false, reason: "too_large" }, 413);
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return response({ ok: false, reason: "invalid_body" }, 400);
    raw = parsed as Record<string, unknown>;
  } catch {
    return response({ ok: false, reason: "invalid_body" }, 400);
  }

  // The trap deliberately returns a generic success and never reaches Resend.
  if (typeof raw.cz_hp === "string" && raw.cz_hp.trim()) return response({ ok: true });

  const email = typeof raw.email === "string" ? raw.email.trim() : "";
  if (email.length > 200 || /[<>"']/.test(email) || !EMAIL_RE.test(email) || raw.updates !== true) {
    return response({ ok: false, reason: "invalid_fields" }, 400);
  }

  const safeEmail = escapeHtml(email);
  const result = await deliverToInbox({
    tag: "villagefront-waitlist",
    defaultFrom: "VillageFront Updates <brief@catchzone.co.uk>",
    idempotencyPrefix: "villagefront-waitlist",
    submissionId: raw.submissionId,
    replyTo: email,
    subject: "VillageFront launch update request",
    text: [
      "A visitor asked for one email when VillageFront is ready to try.",
      `Reply-To: ${email}`,
      "Source: /work/villagefront or /villagefront/maple",
      `Received: ${new Date().toISOString()}`,
      "No automated confirmation email was sent.",
    ].join("\n"),
    html: `<p>A visitor asked for one email when VillageFront is ready to try.</p><p>Reply-To: ${safeEmail}</p><p>Source: /work/villagefront or /villagefront/maple</p><p>No automated confirmation email was sent.</p>`,
  });
  return result.ok
    ? response({ ok: true })
    : response({ ok: false, reason: result.reason }, result.status);
}
