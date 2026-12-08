"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  serviceOptions,
  serviceGroups,
  groupFor,
  stepTwoFor,
  priorityOptions,
  budgetOptions,
  cleanDetail,
  type ConfigOption,
  type ProjectBrief,
} from "@/data/project-config";
import {
  VAT_STATEMENT,
  combinationName,
  entryAmount,
  findCombination,
  formatFrom,
  formatGBP,
  isMonthly,
  offers,
  type Combination,
} from "@/data/pricing";

type SubmitState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success" }
  | { status: "error"; reason: "unavailable" | "rate_limited" | "invalid" };

const TOTAL_STEPS = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const labelFor = (options: ConfigOption[], id: string) => options.find((o) => o.id === id)?.label ?? id;

function newSubmissionId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** "£150", "From £750", "From £49 / month" — the lowest public figure behind a form option. */
function priceHint(serviceId: string): string | undefined {
  const matching = offers.filter((o) => o.enquiryService === serviceId);
  const priced = matching
    .map((o) => ({ amount: entryAmount(o.price), monthly: isMonthly(o.price), fixed: o.price.kind === "fixed" }))
    .filter((p): p is { amount: number; monthly: boolean; fixed: boolean } => p.amount !== undefined)
    .sort((a, b) => a.amount - b.amount);
  const first = priced[0];
  if (!first) return matching.some((o) => o.price.kind === "tailored") ? "Tailored quotation" : undefined;
  if (serviceId === "school-hr") return `From ${formatGBP(1.75)} per employee / month`;
  if (first.monthly) return `${priced.length > 1 || !first.fixed ? "From " : ""}${formatGBP(first.amount)} / month`;
  return first.fixed && priced.length === 1 ? formatGBP(first.amount) : formatFrom(first.amount);
}

/**
 * Deep links: `?service=premium-website` preselects one service;
 * `?service=premium-website,mobile-app` preselects an approved combination;
 * `&plan=` preselects a step-2 answer and `&staff=` a School HR headcount.
 * Unknown values are ignored, so the form simply starts empty. Never personal data.
 */
function readPreset(): { buildType: string; combination: Combination | null; plan: string; detail: string } | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("service");
  if (!raw) return null;
  const ids = raw.split(",").map((id) => id.trim()).filter(Boolean).slice(0, 2);
  let buildType = "";
  let combination: Combination | null = null;
  if (ids.length === 2) {
    combination = findCombination(ids) ?? null;
    if (!combination) return null;
    buildType = combination.services[0];
  } else if (serviceOptions.some((o) => o.id === ids[0])) {
    buildType = ids[0]!;
  } else {
    return null;
  }
  const planParam = params.get("plan") ?? "";
  const plan = stepTwoFor(buildType).options.some((o) => o.id === planParam) ? planParam : "";
  const detail = groupFor(buildType) === "school-hr" ? cleanDetail(buildType, params.get("staff") ?? "") : "";
  return { buildType, combination, plan, detail };
}

function buildMailto(brief: ProjectBrief) {
  const subject = `Project brief — ${brief.name}${brief.company ? ` (${brief.company})` : ""}`;
  const combo = brief.combination ? findCombination(brief.combination) : undefined;
  const stepTwo = stepTwoFor(brief.buildType);
  const body = [
    `Service: ${combo ? `${combinationName(combo)} (combined build)` : labelFor(serviceOptions, brief.buildType)}`,
    `${stepTwo.question} ${labelFor(stepTwo.options, brief.startingPoint)}`,
    ...(brief.detail && stepTwo.detail ? [`${stepTwo.detail.label.replace(" (optional)", "")}: ${brief.detail}`] : []),
    `Priorities: ${brief.priorities.map((id) => labelFor(priorityOptions, id)).join(", ")}`,
    `Budget: ${labelFor(budgetOptions, brief.budget)}`,
    "",
    `Name: ${brief.name}`,
    `Email: ${brief.email}`,
    `Company: ${brief.company || "—"}`,
    `Phone: ${brief.phone || "—"}`,
    "",
    "Description:",
    brief.description,
  ].join("\n");

  return `mailto:info@catchzone.co.uk?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function OptionGrid({
  options,
  selected,
  onSelect,
  multi = false,
  hint,
  compact = false,
}: {
  options: { id: string; label: string }[];
  selected: string[];
  onSelect: (id: string) => void;
  multi?: boolean;
  hint?: (id: string) => string | undefined;
  compact?: boolean;
}) {
  return (
    <div className={`grid sm:grid-cols-2 ${compact ? "gap-2.5" : "gap-3"}`}>
      {options.map((option) => {
        const isSelected = selected.includes(option.id);
        const note = hint?.(option.id);
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(option.id)}
            className={`rounded-xl border text-left text-sm font-medium transition-colors ${compact ? "px-4 py-3" : "px-5 py-4"} ${
              isSelected
                ? "border-accent-cyan bg-accent-cyan/10 text-accent-cyan"
                : "border-line bg-surface text-ink-muted hover:border-ink/30 hover:text-ink"
            }`}
          >
            {multi && (
              <span
                aria-hidden="true"
                className={`mr-2 inline-block h-3 w-3 rounded-sm border align-middle ${
                  isSelected ? "border-accent-cyan bg-accent-cyan" : "border-ink/30"
                }`}
              />
            )}
            {option.label}
            {note && <span className="mono mt-0.5 block text-[11px] font-normal text-ink-faint">{note}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function ProjectConfigurator() {
  const [step, setStep] = useState(0);
  const [buildType, setBuildType] = useState("");
  // A "Better Together" combination chosen on /pricing (two services).
  const [combination, setCombination] = useState<Combination | null>(null);
  const [startingPoint, setStartingPoint] = useState("");
  // Optional step-2 detail: website address, tools in use or School HR staff count.
  const [detail, setDetail] = useState("");
  const [priorities, setPriorities] = useState<string[]>([]);
  const [budget, setBudget] = useState("");
  const [contact, setContact] = useState({
    name: "",
    email: "",
    company: "",
    phone: "",
    description: "",
  });
  const [honeypot, setHoneypot] = useState("");
  // One id per brief: a retried request (double click, flaky network) can't send twice.
  const submissionId = useRef<string>("");
  const [submitState, setSubmitState] = useState<SubmitState>({ status: "idle" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Preselect from a Pricing CTA. Read after hydration so the page stays static.
  useEffect(() => {
    const preset = readPreset();
    if (!preset) return;
    setBuildType(preset.buildType);
    setCombination(preset.combination);
    if (preset.plan) setStartingPoint(preset.plan);
    if (preset.detail) setDetail(preset.detail);
  }, []);

  function selectBuildType(id: string) {
    setCombination(null);
    // Step 2 depends on the kind of service — keep an answer only if it still applies.
    if (groupFor(id) !== groupFor(buildType)) {
      setStartingPoint("");
      setDetail("");
    }
    setBuildType(id);
  }

  const stepTwo = stepTwoFor(buildType);

  function goTo(nextStep: number) {
    setStep(nextStep);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  function togglePriority(id: string) {
    setPriorities((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
  }

  const canProceed = [
    !!buildType,
    !!startingPoint,
    priorities.length > 0,
    !!budget,
    true,
  ][step];

  const brief: ProjectBrief = {
    buildType,
    startingPoint,
    priorities,
    budget,
    ...contact,
    ...(detail.trim() ? { detail: detail.trim() } : {}),
    ...(combination ? { combination: [...combination.services] } : {}),
  };

  function validateContact(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!contact.name.trim()) errors.name = "Please enter your name.";
    if (!contact.email.trim()) {
      errors.email = "Please enter your email.";
    } else if (!EMAIL_RE.test(contact.email.trim())) {
      errors.email = "Please enter a valid email address.";
    }
    if (!contact.description.trim()) {
      errors.description = "Tell us a little about what you need.";
    }
    return errors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const errors = validateContact();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setSubmitState({ status: "submitting" });
    if (!submissionId.current) submissionId.current = newSubmissionId();
    try {
      const res = await fetch("/api/start-a-project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...brief, cz_hp: honeypot, submissionId: submissionId.current }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; reason?: string } | null;
      // Success only when the server has genuinely accepted (and sent) the brief.
      if (res.ok && data?.ok === true) {
        setSubmitState({ status: "success" });
      } else if (data?.reason === "rate_limited") {
        setSubmitState({ status: "error", reason: "rate_limited" });
      } else if (data?.reason === "missing_fields" || data?.reason === "invalid_body") {
        setSubmitState({ status: "error", reason: "invalid" });
      } else {
        setSubmitState({ status: "error", reason: "unavailable" });
      }
    } catch {
      setSubmitState({ status: "error", reason: "unavailable" });
    }
  }

  if (submitState.status === "success") {
    return (
      <div className="rounded-2xl border border-accent-cyan/30 bg-surface p-10 text-center">
        <h2 className="font-display text-2xl font-bold text-ink">
          Brief sent.
        </h2>
        <p className="mt-3 text-base text-ink-muted">
          Thanks, {contact.name.split(" ")[0] || "there"} — we&apos;ll be in
          touch at {contact.email}.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="mb-8 flex items-center gap-3">
        <p className="mono text-xs text-ink-faint">
          Step {step + 1} of {TOTAL_STEPS}
        </p>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-line">
          <motion.div
            className="h-full bg-accent-cyan"
            animate={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.fieldset
          key={step}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="border-0 p-0"
        >
          <legend className="sr-only">Step {step + 1}</legend>

          {step === 0 && (
            <div>
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="font-display text-2xl font-bold text-ink outline-none"
              >
                What can we help with?
              </h2>
              <p className="mt-2 text-sm text-ink-muted">Choose the closest match — you can explain the details later.</p>
              <div className="mt-6 space-y-6">
                {serviceGroups.map((group) => (
                  <div key={group.id} role="group" aria-labelledby={`service-group-${group.id}`}>
                    <p id={`service-group-${group.id}`} className="mono mb-2.5 text-[11px] uppercase tracking-[0.18em] text-ink-faint">
                      {group.label}
                    </p>
                    <OptionGrid
                      options={serviceOptions.filter((o) => group.groups.includes(o.group))}
                      selected={combination ? [...combination.services] : buildType ? [buildType] : []}
                      onSelect={selectBuildType}
                      hint={priceHint}
                      compact
                    />
                  </div>
                ))}
              </div>
              {combination && (
                <p className="mt-4 text-sm leading-relaxed text-ink-muted" role="status">
                  Combined build: <span className="font-semibold text-ink">{combinationName(combination)}</span>{" "}
                  <span className="mono text-xs text-accent-cyan">{formatFrom(combination.from)}</span>
                  <span className="block text-xs text-ink-faint">
                    Choose a single option above to change it.
                  </span>
                </p>
              )}
            </div>
          )}

          {step === 1 && (
            <div>
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="font-display text-2xl font-bold text-ink outline-none"
              >
                {stepTwo.question}
              </h2>
              <div className="mt-6">
                <OptionGrid
                  options={stepTwo.options}
                  selected={startingPoint ? [startingPoint] : []}
                  onSelect={setStartingPoint}
                />
              </div>
              {stepTwo.detail && (
                <div className="mt-6">
                  <label htmlFor="detail" className="mono text-xs uppercase tracking-wider text-ink-faint">
                    {stepTwo.detail.label}
                  </label>
                  <input
                    id="detail"
                    inputMode={stepTwo.detail.inputMode}
                    type="text"
                    autoComplete={stepTwo.detail.inputMode === "url" ? "url" : "off"}
                    maxLength={stepTwo.detail.maxLength}
                    aria-describedby="detail-hint"
                    value={detail}
                    onChange={(e) =>
                      setDetail(
                        stepTwo.detail!.inputMode === "numeric" ? e.target.value.replace(/[^\d]/g, "") : e.target.value,
                      )
                    }
                    className="mt-2 w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan/30"
                  />
                  <p id="detail-hint" className="mt-1.5 text-xs text-ink-faint">
                    {stepTwo.detail.hint}
                  </p>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div>
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="font-display text-2xl font-bold text-ink outline-none"
              >
                What matters most?
              </h2>
              <p className="mt-2 text-sm text-ink-muted">Select all that apply.</p>
              <div className="mt-6">
                <OptionGrid
                  options={priorityOptions}
                  selected={priorities}
                  onSelect={togglePriority}
                  multi
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="font-display text-2xl font-bold text-ink outline-none"
              >
                What budget do you have in mind?
              </h2>
              <p className="mt-2 text-sm text-ink-muted">A rough guide is fine — it helps us suggest the right scope.</p>
              <div className="mt-6">
                <OptionGrid
                  options={budgetOptions}
                  selected={budget ? [budget] : []}
                  onSelect={setBudget}
                />
              </div>
              <p className="mt-4 text-xs text-ink-faint">{VAT_STATEMENT}</p>
            </div>
          )}

          {step === 4 && (
            <div>
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="font-display text-2xl font-bold text-ink outline-none"
              >
                Tell us about it
              </h2>

              {/* Honeypot — hidden from real visitors, catches basic bots. The
                  name is deliberately not one browser autofill recognises. */}
              <div className="absolute left-[-9999px] top-auto h-0 w-0 overflow-hidden" aria-hidden="true">
                <label htmlFor="cz_hp">Leave this field empty</label>
                <input
                  id="cz_hp"
                  name="cz_hp"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-1">
                  <label htmlFor="name" className="mono text-xs uppercase tracking-wider text-ink-faint">
                    Name
                  </label>
                  <input
                    id="name"
                    required
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? "name-error" : undefined}
                    value={contact.name}
                    onChange={(e) => setContact({ ...contact, name: e.target.value })}
                    className={`mt-2 w-full rounded-lg border bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan/30 ${fieldErrors.name ? "border-red-400/60" : "border-line"}`}
                  />
                  {fieldErrors.name && (
                    <p id="name-error" role="alert" className="mt-1.5 text-xs text-red-400">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>
                <div className="sm:col-span-1">
                  <label htmlFor="email" className="mono text-xs uppercase tracking-wider text-ink-faint">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? "email-error" : undefined}
                    value={contact.email}
                    onChange={(e) => setContact({ ...contact, email: e.target.value })}
                    className={`mt-2 w-full rounded-lg border bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan/30 ${fieldErrors.email ? "border-red-400/60" : "border-line"}`}
                  />
                  {fieldErrors.email && (
                    <p id="email-error" role="alert" className="mt-1.5 text-xs text-red-400">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>
                <div className="sm:col-span-1">
                  <label htmlFor="company" className="mono text-xs uppercase tracking-wider text-ink-faint">
                    Company
                  </label>
                  <input
                    id="company"
                    value={contact.company}
                    onChange={(e) => setContact({ ...contact, company: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan/30"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label htmlFor="phone" className="mono text-xs uppercase tracking-wider text-ink-faint">
                    Phone <span className="text-ink-faint">(optional)</span>
                  </label>
                  <input
                    id="phone"
                    value={contact.phone}
                    onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan/30"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="description" className="mono text-xs uppercase tracking-wider text-ink-faint">
                    What do you need?
                  </label>
                  <textarea
                    id="description"
                    required
                    rows={5}
                    aria-invalid={Boolean(fieldErrors.description)}
                    aria-describedby={fieldErrors.description ? "description-error" : undefined}
                    value={contact.description}
                    onChange={(e) => setContact({ ...contact, description: e.target.value })}
                    className={`mt-2 w-full resize-none rounded-lg border bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan/30 ${fieldErrors.description ? "border-red-400/60" : "border-line"}`}
                  />
                  {fieldErrors.description && (
                    <p id="description-error" role="alert" className="mt-1.5 text-xs text-red-400">
                      {fieldErrors.description}
                    </p>
                  )}
                </div>
              </div>

              {submitState.status === "error" && (
                <div
                  role="alert"
                  className="mt-6 rounded-xl border border-red-400/30 bg-red-400/5 p-5 text-sm text-ink-muted"
                >
                  {submitState.reason === "rate_limited" ? (
                    <p>
                      We&apos;ve received several briefs from this connection in
                      the last few minutes. Please wait a little and try again,
                      or send it by email below. Nothing has been lost.
                    </p>
                  ) : submitState.reason === "invalid" ? (
                    <p>
                      Some of your answers didn&apos;t come through. Please check
                      each step and try again, or send it by email below.
                    </p>
                  ) : (
                    <p>
                      Sorry, your brief couldn&apos;t be sent just now. Nothing has
                      been lost: try again in a moment, or send it straight to
                      info@catchzone.co.uk from your own email.
                    </p>
                  )}
                  <a
                    href={buildMailto(brief)}
                    className="mt-4 inline-block rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-void"
                  >
                    Send via email
                  </a>
                </div>
              )}
            </div>
          )}
        </motion.fieldset>
      </AnimatePresence>

      <div className="mt-10 flex items-center justify-between">
        <button
          type="button"
          onClick={() => goTo(Math.max(0, step - 1))}
          className={`text-sm font-semibold text-ink-muted transition-colors hover:text-ink ${step === 0 ? "invisible" : ""}`}
        >
          ← Back
        </button>

        {step < TOTAL_STEPS - 1 ? (
          <button
            key="continue"
            type="button"
            disabled={!canProceed}
            onClick={() => goTo(step + 1)}
            className="rounded-full bg-ink px-7 py-3 text-sm font-semibold text-void transition-colors hover:bg-accent-cyan disabled:cursor-not-allowed disabled:opacity-40"
          >
            Continue →
          </button>
        ) : (
          <button
            key="submit"
            type="submit"
            disabled={submitState.status === "submitting"}
            className="rounded-full bg-ink px-7 py-3 text-sm font-semibold text-void transition-colors hover:bg-accent-cyan disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitState.status === "submitting" ? "Sending…" : "Send Project Brief"}
          </button>
        )}
      </div>
    </form>
  );
}
