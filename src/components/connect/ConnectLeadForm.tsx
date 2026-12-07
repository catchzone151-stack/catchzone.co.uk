"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { industrySummary } from "@/lib/connect/engine";
import {
  BUDGET_OPTIONS,
  CONTACT_PREFERENCES,
  LEAD_LIMITS,
  PHONE_RE,
  TIMESCALE_OPTIONS,
  budgetBand,
  leadTopicLabel,
  type ContactPreference,
  type LeadTopic,
} from "@/lib/connect/leads";
import type { ConnectState } from "@/lib/connect/types";
import type { OfferId } from "@/data/pricing";
import { HEADCOUNT_MESSAGES, parseHeadcount } from "@/lib/schoolHrPricing";

export interface LeadRequest {
  topic: LeadTopic;
  /** Offers recommended in the conversation (ids only — no transcript is sent). */
  recommended: OfferId[];
  staff?: number;
  plan?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const field =
  "mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-base text-ink outline-none transition-colors focus:border-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan/30 sm:text-sm";
const labelCls = "mono text-[11px] uppercase tracking-wider text-ink-faint";
const primaryBtn =
  "inline-flex min-h-[44px] items-center justify-center rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-void transition-colors hover:bg-accent-cyan disabled:cursor-not-allowed disabled:opacity-60";
const secondaryBtn =
  "inline-flex min-h-[44px] items-center justify-center rounded-full border border-line px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-accent-cyan hover:text-accent-cyan";

function newSubmissionId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** A starting point for the requirements box, from what Connect recognised (editable). */
function draftMessage(request: LeadRequest, state: ConnectState): string {
  const lines: string[] = [];
  const about = industrySummary(state);
  if (about) lines.push(`About us: ${about}.`);
  if (request.topic === "call") lines.push("I’d like to arrange a call.");
  else if (request.topic === "school-hr" && request.plan) lines.push(`Interested in: School HR ${request.plan === "standard" ? "Standard" : "Essentials"}.`);
  else if (request.topic !== "general") lines.push(`Interested in: ${leadTopicLabel(request.topic)}.`);
  return lines.join("\n");
}

type Phase = { kind: "edit" } | { kind: "review" } | { kind: "sending" } | { kind: "error"; message: string };

/**
 * The enquiry step inside CatchZone Connect. Collects only what's needed,
 * validates in the browser and again on the server, asks the visitor to
 * review and confirm, and reports success only after the server confirms
 * the email was accepted. Nothing is saved in the browser.
 */
export function ConnectLeadForm({
  request,
  state,
  page,
  onCancel,
  onSent,
}: {
  request: LeadRequest;
  state: ConnectState;
  page: string;
  onCancel: () => void;
  onSent: () => void;
}) {
  const school = request.topic === "school-hr";
  const [fields, setFields] = useState({
    name: "",
    organisation: "",
    email: "",
    phone: "",
    preference: "email" as ContactPreference,
    message: draftMessage(request, state),
    budget: school ? "" : budgetBand(state.budget),
    timescale: "",
    staff: school && request.staff ? String(request.staff) : "",
  });
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<Phase>({ kind: "edit" });
  const submissionId = useRef("");
  const reviewRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const formId = useId();

  useEffect(() => {
    if (phase.kind === "review") reviewRef.current?.focus();
    if (phase.kind === "error") errorRef.current?.focus();
  }, [phase.kind]);

  const set =
    (k: keyof typeof fields) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setFields((f) => ({ ...f, [k]: e.target.value }));

  function validate() {
    const next: Record<string, string> = {};
    if (!fields.name.trim()) next.name = "Please enter your name.";
    if (!fields.email.trim()) next.email = "Please enter your email address.";
    else if (!EMAIL_RE.test(fields.email.trim())) next.email = "Please enter a valid email address.";
    if (fields.preference === "phone" && !fields.phone.trim()) next.phone = "Please add a phone number so we can call you.";
    else if (fields.phone.trim() && !PHONE_RE.test(fields.phone.trim())) next.phone = "Please check the phone number.";
    if (!fields.message.trim()) next.message = "Please tell us a little about what you need.";
    if (school && fields.staff.trim()) {
      const parsed = parseHeadcount(fields.staff);
      if (!parsed.ok) next.staff = HEADCOUNT_MESSAGES[parsed.reason];
    }
    return next;
  }

  function review(e: React.FormEvent) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`cz-lead-${first}`)?.focus();
      return;
    }
    setPhase({ kind: "review" });
  }

  async function send() {
    if (phase.kind === "sending") return;
    if (!submissionId.current) submissionId.current = newSubmissionId();
    setPhase({ kind: "sending" });
    const generic = "Sorry — your enquiry couldn’t be sent just now, so nothing has been delivered yet. Please try again, or email us directly.";
    try {
      const res = await fetch("/api/connect/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: request.topic,
          recommended: request.recommended,
          name: fields.name.trim(),
          organisation: fields.organisation.trim(),
          email: fields.email.trim(),
          phone: fields.phone.trim(),
          contactPreference: fields.preference,
          message: fields.message.trim(),
          budget: fields.budget,
          timescale: fields.timescale,
          staff: school && fields.staff.trim() ? fields.staff.trim() : undefined,
          page,
          cz_hp: honeypot,
          submissionId: submissionId.current,
        }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; reason?: string } | null;
      if (res.ok && data?.ok === true) {
        onSent();
        return;
      }
      setPhase({
        kind: "error",
        message:
          data?.reason === "rate_limited"
            ? "We’ve received several messages from this connection recently. Please wait a few minutes and try again, or email us directly."
            : data?.reason === "missing_fields" || data?.reason === "invalid_phone" || data?.reason === "phone_required" || data?.reason === "invalid_staff"
              ? "Some details didn’t come through correctly. Please edit them and try again."
              : generic,
      });
    } catch {
      setPhase({ kind: "error", message: generic });
    }
  }

  const err = (k: string) =>
    errors[k] ? (
      <p id={`cz-lead-${k}-error`} className="mt-1 text-xs text-red-400 light:text-red-700">
        {errors[k]}
      </p>
    ) : null;
  const described = (k: string) => (errors[k] ? `cz-lead-${k}-error` : undefined);
  const prefLabel = CONTACT_PREFERENCES.find((p) => p.id === fields.preference)!.label;
  const budgetLabel = BUDGET_OPTIONS.find((o) => o.id === fields.budget)?.label;
  const timescaleLabel = TIMESCALE_OPTIONS.find((o) => o.id === fields.timescale)?.label;
  const mailto = `mailto:info@catchzone.co.uk?subject=${encodeURIComponent(`Enquiry — ${leadTopicLabel(request.topic)}`)}`;

  if (phase.kind !== "edit") {
    const rows: [string, string][] = [
      ["Enquiry", leadTopicLabel(request.topic)],
      ["Name", fields.name.trim()],
      ...(fields.organisation.trim() ? ([[school ? "School or trust" : "Business", fields.organisation.trim()]] as [string, string][]) : []),
      ["Email", fields.email.trim()],
      ...(fields.phone.trim() ? ([["Phone", fields.phone.trim()]] as [string, string][]) : []),
      ["Contact by", prefLabel],
      ...(school && fields.staff.trim() ? ([["Staff", fields.staff.trim()]] as [string, string][]) : []),
      ...(budgetLabel ? ([["Budget", budgetLabel]] as [string, string][]) : []),
      ...(timescaleLabel ? ([["Timescale", timescaleLabel]] as [string, string][]) : []),
    ];
    return (
      <section className="mt-4 rounded-2xl border border-accent-cyan/30 bg-surface-raised p-4" aria-labelledby={`${formId}-review`}>
        <h3 id={`${formId}-review`} ref={reviewRef} tabIndex={-1} className="font-display text-sm font-bold text-ink outline-none">
          Check your enquiry before sending
        </h3>
        <dl className="mt-3 space-y-1.5 text-[12.5px]">
          {rows.map(([k, v]) => (
            <div key={k} className="flex gap-3">
              <dt className="w-24 shrink-0 text-ink-faint">{k}</dt>
              <dd className="min-w-0 break-words text-ink">{v}</dd>
            </div>
          ))}
          <div className="flex gap-3">
            <dt className="w-24 shrink-0 text-ink-faint">Details</dt>
            <dd className="min-w-0 whitespace-pre-wrap break-words text-ink">{fields.message.trim()}</dd>
          </div>
        </dl>
        {phase.kind === "error" && (
          <div ref={errorRef} tabIndex={-1} role="alert" className="mt-3 rounded-xl border border-red-400/30 bg-red-400/5 p-3 text-xs leading-relaxed text-ink-muted outline-none">
            <p>{phase.message}</p>
            <p className="mt-1.5">
              Email{" "}
              <a href={mailto} className="font-semibold text-ink underline underline-offset-2">
                info@catchzone.co.uk
              </a>{" "}
              or use the{" "}
              <Link href="/start-a-project" className="font-semibold text-ink underline underline-offset-2">
                Start a Project form
              </Link>
              .
            </p>
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={send} disabled={phase.kind === "sending"} className={primaryBtn}>
            {phase.kind === "sending" ? "Sending…" : phase.kind === "error" ? "Try again" : "Confirm and send"}
          </button>
          <button type="button" onClick={() => setPhase({ kind: "edit" })} disabled={phase.kind === "sending"} className={secondaryBtn}>
            Edit details
          </button>
        </div>
        <p className="mt-3 text-[11.5px] leading-relaxed text-ink-faint">
          Only these details are sent — not this conversation. See our{" "}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">
            privacy policy
          </Link>
          .
        </p>
      </section>
    );
  }

  return (
    <form onSubmit={review} noValidate aria-labelledby={`${formId}-title`} className="mt-4 space-y-3 rounded-2xl border border-line bg-surface-raised p-4">
      <p id={`${formId}-title`} className="text-xs font-semibold text-ink">
        {leadTopicLabel(request.topic)} <span className="font-normal text-ink-muted">· * required</span>
      </p>

      {/* Honeypot — hidden from people; the name is one autofill never targets. */}
      <div className="absolute left-[-9999px] top-auto h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor="cz-lead-hp">Leave this field empty</label>
        <input id="cz-lead-hp" name="cz_hp" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>

      <div>
        <label htmlFor="cz-lead-name" className={labelCls}>Name *</label>
        <input id="cz-lead-name" autoComplete="name" maxLength={LEAD_LIMITS.name} value={fields.name} onChange={set("name")} aria-invalid={Boolean(errors.name)} aria-describedby={described("name")} className={field} />
        {err("name")}
      </div>
      <div>
        <label htmlFor="cz-lead-organisation" className={labelCls}>{school ? "School or trust" : "Business or organisation"}</label>
        <input id="cz-lead-organisation" autoComplete="organization" maxLength={LEAD_LIMITS.organisation} value={fields.organisation} onChange={set("organisation")} className={field} />
      </div>
      <div>
        <label htmlFor="cz-lead-email" className={labelCls}>Email *</label>
        <input id="cz-lead-email" type="email" inputMode="email" autoComplete="email" maxLength={LEAD_LIMITS.email} value={fields.email} onChange={set("email")} aria-invalid={Boolean(errors.email)} aria-describedby={described("email")} className={field} />
        {err("email")}
      </div>
      <fieldset>
        <legend className={labelCls}>Preferred contact</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {CONTACT_PREFERENCES.map((p) => (
            <label key={p.id} className={`inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] focus-within:ring-2 focus-within:ring-accent-cyan/40 ${fields.preference === p.id ? "border-accent-cyan bg-accent-cyan/10 text-ink" : "border-line text-ink-muted"}`}>
              <input type="radio" name={`${formId}-pref`} value={p.id} checked={fields.preference === p.id} onChange={() => setFields((f) => ({ ...f, preference: p.id }))} className="sr-only" />
              {p.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="cz-lead-phone" className={labelCls}>Phone{fields.preference === "phone" ? " *" : ""}</label>
        <input id="cz-lead-phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={LEAD_LIMITS.phone} value={fields.phone} onChange={set("phone")} aria-invalid={Boolean(errors.phone)} aria-describedby={described("phone")} className={field} />
        {err("phone")}
      </div>
      {school && (
        <div>
          <label htmlFor="cz-lead-staff" className={labelCls}>Number of staff</label>
          <input id="cz-lead-staff" inputMode="numeric" autoComplete="off" maxLength={7} value={fields.staff} onChange={set("staff")} aria-invalid={Boolean(errors.staff)} aria-describedby={described("staff")} className={field} />
          {err("staff")}
        </div>
      )}
      <div>
        <label htmlFor="cz-lead-message" className={labelCls}>Your requirements *</label>
        <textarea id="cz-lead-message" rows={4} maxLength={LEAD_LIMITS.message} value={fields.message} onChange={set("message")} aria-invalid={Boolean(errors.message)} aria-describedby={described("message")} placeholder="What would you like to achieve? Anything we should know?" className={`${field} resize-none`} />
        {err("message")}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {!school && (
          <div>
            <label htmlFor="cz-lead-budget" className={labelCls}>Budget (optional)</label>
            <select id="cz-lead-budget" value={fields.budget} onChange={set("budget")} className={field}>
              <option value="">—</option>
              {BUDGET_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="cz-lead-timescale" className={labelCls}>Timescale (optional)</label>
          <select id="cz-lead-timescale" value={fields.timescale} onChange={set("timescale")} className={field}>
            <option value="">—</option>
            {TIMESCALE_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>
      <p className="text-[11.5px] leading-relaxed text-ink-muted">
        Please don’t include passwords, payment details or staff records. We’ll use these details only to reply. See our{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">
          privacy policy
        </Link>
        .
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={primaryBtn}>
          Review enquiry
        </button>
        <button type="button" onClick={onCancel} className={secondaryBtn}>
          Not now
        </button>
      </div>
    </form>
  );
}
