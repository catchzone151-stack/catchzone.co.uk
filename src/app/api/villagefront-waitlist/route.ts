import { NextResponse } from "next/server";

/**
 * VillageFront waitlist. Sends each sign-up by email through Resend, using the
 * same RESEND_API_KEY / RESEND_TO_EMAIL as the project form. Without them it
 * reports failure, so nobody is told they joined a list that does not exist.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const attempts = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (attempts.size > 5000) attempts.clear();
  const recent = [...(attempts.get(ip) ?? []).filter((time) => now - time < WINDOW_MS), now];
  attempts.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip") ?? "unknown";
  if (isRateLimited(ip)) return NextResponse.json({ ok: false, reason: "rate_limited" }, { status: 429 });

  const body = (await request.json().catch(() => null)) as { email?: unknown; website?: unknown } | null;
  if (!body) return NextResponse.json({ ok: false, reason: "invalid_body" }, { status: 400 });
  // Honeypot: look successful to a bot, send nothing.
  if (body.website) return NextResponse.json({ ok: true });

  const email = typeof body.email === "string" ? body.email.trim().slice(0, 200) : "";
  if (!EMAIL_RE.test(email)) return NextResponse.json({ ok: false, reason: "invalid_email" }, { status: 400 });

  const apiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.RESEND_TO_EMAIL;
  if (!apiKey || !toEmail) return NextResponse.json({ ok: false, reason: "unconfigured" }, { status: 503 });

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "VillageFront Waitlist <brief@catchzone.co.uk>",
        to: [toEmail],
        reply_to: email,
        subject: "VillageFront waitlist sign-up",
        text: `${email}\n\nAsked for one email when VillageFront is ready to try.\nPage: /villagefront/maple\nWhen: ${new Date().toISOString()}`,
      }),
    });
    if (!response.ok) throw new Error("send failed");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, reason: "send_failed" }, { status: 502 });
  }
}
