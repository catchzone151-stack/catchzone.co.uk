"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { VAT_STATEMENT } from "@/data/pricing";
import {
  BUDGET_OPTIONS,
  BUSINESS_TYPE_MAX,
  CONTACT_PREFERENCES,
  LEAD_LIMITS,
  PHONE_RE,
  SERVICE_GROUPS,
  TIMESCALE_OPTIONS,
  enquiryServiceLabel,
  featureLabel,
  problemLabel,
  type ContactPreference,
  type EnquiryContext,
  type LeadTopic,
} from "@/lib/connect/leads";
import type { FeatureId, ProblemId } from "@/lib/connect/interpret";
import { HEADCOUNT_MESSAGES, parseHeadcount } from "@/lib/schoolHrPricing";

/** What the conversation established, carried into the form (every part editable). */
export type LeadRequest = EnquiryContext;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const field =
  "mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-base text-ink outline-none transition-colors focus:border-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan/30 sm:text-sm";
const labelCls = "mono text-[11px] uppercase tracking-wider text-ink-faint";
const primaryBtn =
  "inline-flex min-h-[44px] items-center justify-center rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-void transition-colors hover:bg-accent-cyan disabled:cursor-not-allowed disabled:opacity-60";
const secondaryBtn =
  "inline-flex min-h-[44px] items-center justify-center rounded-full border border-line px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-accent-cyan hover:text-accent-cyan disabled:opacity-50";

const STAGES = ["Your requirements", "Contact details", "Review and send"] as const;
const PLAN_OPTIONS = [
  { id: "", label: "Not sure yet" },
  { id: "essentials", label: "Essentials" },
  { id: "standard", label: "Standard" },
];

function newSubmissionId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

type Phase = { kind: "edit" } | { kind: "sending" } | { kind: "error"; message: string };

/**
 * The enquiry step inside CatchZone Connect, in three short stages:
 * requirements (pre-filled from the conversation, all editable) → contact
 * details → review. Only name and email are required (plus a phone number
 * when the visitor asks to be phoned). Validated here and again on the
 * server; success is shown only after the server confirms the email was
 * accepted. Nothing is saved in the browser and no transcript is sent.
 */
export function ConnectLeadForm({
  request,
  page,
  onCancel,
  onSent,
}: {
  request: LeadRequest;
  page: string;
  onCancel: () => void;
  onSent: (summary: { service: string; preference: string }) => void;
}) {
  const [stage, setStage] = useState(0);
  const [fields, setFields] = useState({
    topic: request.topic as LeadTopic,
    businessType: request.businessType,
    features: request.features as FeatureId[],
    problems: request.problems as ProblemId[],
    message: "",
    budget: request.budget,
    timescale: "",
    staff: request.staff ? String(request.staff) : "",
    plan: request.plan ?? "",
    name: "",
    organisation: "",
    email: "",
    phone: "",
    preference: "email" as ContactPreference,
  });
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<Phase>({ kind: "edit" });
  const submissionId = useRef("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  const formId = useId();

  const school = fields.topic === "school-hr";
  const combination = fields.topic === "combination" ? request.combination : undefined;
  const service = enquiryServiceLabel(fields.topic, combination);
  const contextChips = [
    ...request.features.map((id) => ({ kind: "features" as const, id, label: featureLabel(id) })),
    ...request.problems.map((id) => ({ kind: "problems" as const, id, label: problemLabel(id) })),
  ];

  // Move focus to the stage heading as the visitor moves between stages (not on first render).
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    headingRef.current?.focus();
  }, [stage]);
  useEffect(() => {
    if (phase.kind === "error") errorRef.current?.focus();
  }, [phase.kind]);

  function update<K extends keyof typeof fields>(k: K, v: (typeof fields)[K]) {
    // A changed enquiry is a new submission (the duplicate-protection key follows the content).
    submissionId.current = "";
    setFields((f) => ({ ...f, [k]: v }));
  }
  const set =
    (k: "businessType" | "message" | "budget" | "timescale" | "staff" | "plan" | "name" | "organisation" | "email" | "phone") =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      update(k, e.target.value);
  function toggle(kind: "features" | "problems", id: string) {
    const list = fields[kind] as string[];
    update(kind, (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]) as never);
  }

  function validate(s: number) {
    const next: Record<string, string> = {};
    if (s === 0) {
      if (fields.topic === "general" && !fields.message.trim()) next.message = "Please tell us a little about what you need.";
      if (school && fields.staff.trim()) {
        const parsed = parseHeadcount(fields.staff);
        if (!parsed.ok) next.staff = HEADCOUNT_MESSAGES[parsed.reason];
      }
    }
    if (s === 1) {
      if (!fields.name.trim()) next.name = "Please enter your name.";
      if (!fields.email.trim()) next.email = "Please enter your email address.";
      else if (!EMAIL_RE.test(fields.email.trim())) next.email = "Please enter a valid email address.";
      if (fields.preference === "phone" && !fields.phone.trim()) next.phone = "Please add a phone number so we can call you.";
      else if (fields.phone.trim() && !PHONE_RE.test(fields.phone.trim())) next.phone = "Please check the phone number.";
    }
    return next;
  }

  function next(e: React.FormEvent) {
    e.preventDefault();
    const found = validate(stage);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`cz-lead-${first}`)?.focus();
      return;
    }
    setStage((s) => Math.min(2, s + 1));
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
          topic: fields.topic,
          combination,
          recommended: request.recommended,
          businessType: fields.businessType.trim(),
          features: fields.features,
          problems: fields.problems,
          name: fields.name.trim(),
          organisation: fields.organisation.trim(),
          email: fields.email.trim(),
          phone: fields.phone.trim(),
          contactPreference: fields.preference,
          message: fields.message.trim(),
          budget: school ? "" : fields.budget,
          timescale: fields.timescale,
          staff: school && fields.staff.trim() ? fields.staff.trim() : undefined,
          plan: school ? fields.plan : undefined,
          page,
          cz_hp: honeypot,
          submissionId: submissionId.current,
        }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; reason?: string } | null;
      if (res.ok && data?.ok === true) {
        onSent({ service, preference: CONTACT_PREFERENCES.find((p) => p.id === fields.preference)!.label.toLowerCase() });
        return;
      }
      setPhase({
        kind: "error",
        message:
          data?.reason === "rate_limited"
            ? "We’ve received several messages from this connection recently. Please wait a few minutes and try again, or email us directly."
            : data?.reason === "missing_fields" || data?.reason === "invalid_phone" || data?.reason === "phone_required" || data?.reason === "invalid_staff"
              ? "Some details didn’t come through correctly. Please edit them and try again."
              : data?.reason === "unconfigured"
                ? "Online enquiries aren’t switched on just yet, so nothing has been sent. Please email us directly — we’d be glad to help."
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
  const mailto = `mailto:info@catchzone.co.uk?subject=${encodeURIComponent(`Enquiry — ${service}`)}`;

  const header = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="mono text-[10px] uppercase tracking-[0.16em] text-accent-cyan">
          Step {stage + 1} of 3
        </p>
        <h3 ref={headingRef} tabIndex={-1} id={`${formId}-title`} className="mt-1 font-display text-sm font-bold text-ink outline-none">
          {STAGES[stage]}
        </h3>
      </div>
      <ol className="mt-1 flex shrink-0 gap-1.5" aria-hidden="true">
        {STAGES.map((s, i) => (
          <li key={s} className={`h-1 w-6 rounded-full ${i <= stage ? "bg-accent-cyan" : "bg-ink/15"}`} />
        ))}
      </ol>
    </div>
  );

  /* ---------------- Stage 3: review ---------------- */
  if (stage === 2) {
    const school2 = school;
    const budgetLabel = BUDGET_OPTIONS.find((o) => o.id === fields.budget)?.label;
    const timescaleLabel = TIMESCALE_OPTIONS.find((o) => o.id === fields.timescale)?.label;
    const prefLabel = CONTACT_PREFERENCES.find((p) => p.id === fields.preference)!.label;
    const planLabel = PLAN_OPTIONS.find((p) => p.id === fields.plan && p.id)?.label;
    const needs = [...fields.features.map(featureLabel), ...fields.problems.map(problemLabel)];
    const rows: [string, string][] = [
      ["Service", service],
      ...(fields.businessType.trim() ? ([["Business type", fields.businessType.trim()]] as [string, string][]) : []),
      ...(school2 && planLabel ? ([["Licence", `School HR ${planLabel}`]] as [string, string][]) : []),
      ...(school2 && fields.staff.trim() ? ([["Staff", fields.staff.trim()]] as [string, string][]) : []),
      ...(needs.length ? ([["Needs", needs.join(" · ")]] as [string, string][]) : []),
      ...(!school2 && budgetLabel ? ([["Budget", budgetLabel]] as [string, string][]) : []),
      ...(timescaleLabel ? ([["Timescale", timescaleLabel]] as [string, string][]) : []),
      ["Name", fields.name.trim()],
      ...(fields.organisation.trim() ? ([[school2 ? "School or trust" : "Business", fields.organisation.trim()]] as [string, string][]) : []),
      ["Email", fields.email.trim()],
      ...(fields.phone.trim() ? ([["Phone", fields.phone.trim()]] as [string, string][]) : []),
      ["Contact by", prefLabel],
    ];
    const busy = phase.kind === "sending";
    return (
      <section data-cz-lead className="mt-4 rounded-2xl border border-accent-cyan/30 bg-surface-raised p-4" aria-labelledby={`${formId}-title`}>
        {header}
        <dl className="mt-3 space-y-1.5 text-[12.5px]">
          {rows.map(([k, v]) => (
            <div key={k} className="flex gap-3">
              <dt className="w-24 shrink-0 text-ink-faint">{k}</dt>
              <dd className="min-w-0 break-words text-ink">{v}</dd>
            </div>
          ))}
          {fields.message.trim() && (
            <div className="flex gap-3">
              <dt className="w-24 shrink-0 text-ink-faint">Details</dt>
              <dd className="min-w-0 whitespace-pre-wrap break-words text-ink">{fields.message.trim()}</dd>
            </div>
          )}
        </dl>
        <p className="mt-3 text-[11.5px] leading-relaxed text-ink-faint">
          Prices are starting points; your written quotation confirms the scope and fee. {VAT_STATEMENT}
        </p>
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
          <button type="button" onClick={send} disabled={busy} aria-disabled={busy} className={primaryBtn}>
            {busy ? "Sending…" : phase.kind === "error" ? "Try again" : "Confirm and send"}
          </button>
          <button type="button" onClick={() => { setPhase({ kind: "edit" }); setStage(0); }} disabled={busy} className={secondaryBtn}>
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

  /* ---------------- Stages 1 and 2 ---------------- */
  return (
    <form data-cz-lead onSubmit={next} noValidate aria-labelledby={`${formId}-title`} className="mt-4 space-y-3 rounded-2xl border border-line bg-surface-raised p-4">
      {header}

      {/* Honeypot — hidden from people; the name is one autofill never targets. */}
      <div className="absolute left-[-9999px] top-auto h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor="cz-lead-hp">Leave this field empty</label>
        <input id="cz-lead-hp" name="cz_hp" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>

      {stage === 0 ? (
        <>
          <div>
            <label htmlFor="cz-lead-topic" className={labelCls}>Service</label>
            <select
              id="cz-lead-topic"
              data-cz-lead-focus=""
              value={fields.topic}
              onChange={(e) => update("topic", e.target.value as LeadTopic)}
              className={field}
            >
              {request.combination && (
                <option value="combination">{enquiryServiceLabel("combination", request.combination)}</option>
              )}
              {SERVICE_GROUPS.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cz-lead-businessType" className={labelCls}>{school ? "School type (optional)" : "Type of business (optional)"}</label>
            <input id="cz-lead-businessType" autoComplete="off" maxLength={BUSINESS_TYPE_MAX} value={fields.businessType} onChange={set("businessType")} placeholder={school ? "e.g. Primary school, academy trust" : "e.g. Restaurant, driving school"} className={field} />
          </div>
          {contextChips.length > 0 && (
            <fieldset>
              <legend className={labelCls}>What you mentioned</legend>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {contextChips.map((c) => {
                  const on = (fields[c.kind] as string[]).includes(c.id);
                  return (
                    <label key={`${c.kind}-${c.id}`} className={`inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[12.5px] focus-within:ring-2 focus-within:ring-accent-cyan/40 ${on ? "border-accent-cyan/60 bg-accent-cyan/10 text-ink" : "border-line text-ink-faint line-through"}`}>
                      <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(c.kind, c.id)} />
                      {c.label}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}
          {school && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cz-lead-plan" className={labelCls}>Licence</label>
                <select id="cz-lead-plan" value={fields.plan} onChange={set("plan")} className={field}>
                  {PLAN_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cz-lead-staff" className={labelCls}>Number of staff</label>
                <input id="cz-lead-staff" inputMode="numeric" autoComplete="off" maxLength={7} value={fields.staff} onChange={set("staff")} aria-invalid={Boolean(errors.staff)} aria-describedby={described("staff")} className={field} />
                {err("staff")}
              </div>
            </div>
          )}
          <div>
            <label htmlFor="cz-lead-message" className={labelCls}>
              Anything else we should know{fields.topic === "general" ? " *" : " (optional)"}
            </label>
            <textarea id="cz-lead-message" rows={3} maxLength={LEAD_LIMITS.message} value={fields.message} onChange={set("message")} aria-invalid={Boolean(errors.message)} aria-describedby={described("message")} placeholder="What would you like to achieve?" className={`${field} resize-none`} />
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
          <p className="text-[11.5px] leading-relaxed text-ink-muted">Please don’t include passwords, payment details or staff records.</p>
        </>
      ) : (
        <>
          <div>
            <label htmlFor="cz-lead-name" className={labelCls}>Name *</label>
            <input id="cz-lead-name" autoComplete="name" maxLength={LEAD_LIMITS.name} value={fields.name} onChange={set("name")} aria-invalid={Boolean(errors.name)} aria-describedby={described("name")} className={field} />
            {err("name")}
          </div>
          <div>
            <label htmlFor="cz-lead-email" className={labelCls}>Email *</label>
            <input id="cz-lead-email" type="email" inputMode="email" autoComplete="email" maxLength={LEAD_LIMITS.email} value={fields.email} onChange={set("email")} aria-invalid={Boolean(errors.email)} aria-describedby={described("email")} className={field} />
            {err("email")}
          </div>
          <div>
            <label htmlFor="cz-lead-organisation" className={labelCls}>{school ? "School or trust (optional)" : "Business name (optional)"}</label>
            <input id="cz-lead-organisation" autoComplete="organization" maxLength={LEAD_LIMITS.organisation} value={fields.organisation} onChange={set("organisation")} className={field} />
          </div>
          <fieldset>
            <legend className={labelCls}>How should we contact you?</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {CONTACT_PREFERENCES.map((p) => (
                <label key={p.id} className={`inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] focus-within:ring-2 focus-within:ring-accent-cyan/40 ${fields.preference === p.id ? "border-accent-cyan bg-accent-cyan/10 text-ink" : "border-line text-ink-muted"}`}>
                  <input type="radio" name={`${formId}-pref`} value={p.id} checked={fields.preference === p.id} onChange={() => update("preference", p.id)} className="sr-only" />
                  {p.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="cz-lead-phone" className={labelCls}>Phone{fields.preference === "phone" ? " *" : " (optional)"}</label>
            <input id="cz-lead-phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={LEAD_LIMITS.phone} value={fields.phone} onChange={set("phone")} aria-invalid={Boolean(errors.phone)} aria-describedby={described("phone")} className={field} />
            {err("phone")}
          </div>
          <p className="text-[11.5px] leading-relaxed text-ink-muted">
            We’ll use these details only to reply. See our{" "}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">
              privacy policy
            </Link>
            .
          </p>
        </>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        <button type="submit" className={primaryBtn}>
          {stage === 0 ? "Continue" : "Review enquiry"}
        </button>
        {stage === 0 ? (
          <button type="button" onClick={onCancel} className={secondaryBtn}>
            Not now
          </button>
        ) : (
          <button type="button" onClick={() => setStage(0)} className={secondaryBtn}>
            Back
          </button>
        )}
      </div>
    </form>
  );
}

