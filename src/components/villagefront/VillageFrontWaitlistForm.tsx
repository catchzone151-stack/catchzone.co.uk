"use client";

import { useRef, useState } from "react";
import Link from "next/link";

type Result =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent" }
  | { kind: "error"; message: string };

export function VillageFrontWaitlistForm() {
  const [result, setResult] = useState<Result>({ kind: "idle" });
  const sending = useRef(false);
  const submissionId = useRef<string | null>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const consent = data.get("updates") === "yes";
    if (!consent) {
      setResult({ kind: "error", message: "Please confirm that we may email you one launch update." });
      return;
    }

    submissionId.current ??=
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    sending.current = true;
    setResult({ kind: "sending" });
    try {
      const response = await fetch("/api/villagefront/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          updates: consent,
          cz_hp: String(data.get("cz_hp") ?? ""),
          submissionId: submissionId.current,
        }),
      });
      const body = (await response.json().catch(() => ({}))) as { ok?: boolean; reason?: string };
      if (response.ok && body.ok) {
        submissionId.current = null;
        form.reset();
        setResult({ kind: "sent" });
      } else if (body.reason === "rate_limited") {
        setResult({ kind: "error", message: "Too many attempts just now. Please wait a little and try again." });
      } else if (body.reason === "unconfigured") {
        setResult({ kind: "error", message: "Launch updates are not available right now. Nothing was added; please email info@catchzone.co.uk." });
      } else {
        setResult({ kind: "error", message: "That did not go through. Nothing was added; please try again or email info@catchzone.co.uk." });
      }
    } catch {
      setResult({ kind: "error", message: "We could not reach the server. Nothing was added; check your connection and try again." });
    } finally {
      sending.current = false;
    }
  }

  return (
    <div className="rounded-3xl border border-line bg-surface p-5 sm:p-7">
      <h2 className="font-display text-xl font-bold text-ink">Get one launch update</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        We will use your email only to let you know when VillageFront is ready to try. This is not an account or a purchase.
      </p>
      {result.kind === "sent" ? (
        <div ref={statusRef} tabIndex={-1} role="status" className="mt-5 rounded-2xl border border-accent-cyan/30 bg-accent-cyan/[0.06] p-4 text-sm text-ink">
          Thanks. Your request was accepted for delivery to CatchZone. You can ask us to remove it by emailing{" "}
          <a className="underline underline-offset-2" href="mailto:info@catchzone.co.uk">info@catchzone.co.uk</a>.
        </div>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-4" aria-describedby="villagefront-updates-note">
          <label className="block text-sm font-medium text-ink" htmlFor="villagefront-email">
            Email address
            <input
              id="villagefront-email"
              name="email"
              type="email"
              required
              maxLength={200}
              autoComplete="email"
              inputMode="email"
              className="mt-2 min-h-12 w-full rounded-xl border border-line bg-void px-4 text-base text-ink placeholder:text-ink-faint focus-visible:outline-accent-cyan"
              placeholder="you@example.com"
            />
          </label>
          <label className="flex items-start gap-3 text-sm leading-relaxed text-ink-muted">
            <input className="mt-1 h-4 w-4 shrink-0 accent-teal-600" type="checkbox" name="updates" value="yes" required />
            <span>Email me one update when VillageFront is ready to try.</span>
          </label>
          <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
            <label>
              Leave this field empty
              <input name="cz_hp" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          {result.kind === "error" && (
            <p ref={statusRef} tabIndex={-1} role="alert" className="text-sm text-red-400">
              {result.message}
            </p>
          )}
          <button
            type="submit"
            disabled={result.kind === "sending"}
            className="min-h-12 rounded-full bg-ink px-6 text-sm font-semibold text-void transition-colors hover:bg-accent-cyan disabled:cursor-wait disabled:opacity-60"
          >
            {result.kind === "sending" ? "Sending…" : "Get launch update"}
          </button>
          <p id="villagefront-updates-note" className="text-xs leading-relaxed text-ink-faint">
            No marketing list, tracking pixel or automated customer reply. Read the{" "}
            <Link className="underline underline-offset-2 hover:text-ink" href="/apps/villagefront/privacy">VillageFront privacy notice</Link>.
          </p>
        </form>
      )}
    </div>
  );
}
