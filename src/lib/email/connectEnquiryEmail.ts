/**
 * Formats a validated CatchZone Connect enquiry as the notification email
 * sent to the CatchZone inbox. Server-only: the API route has already
 * validated and whitelisted every value; this file only labels and escapes.
 */
import { escapeHtml } from "@/lib/email/inboxDelivery";

export interface ConnectEnquiry {
  /** Human label of the selected service / combination / request, from a whitelist. */
  service: string;
  /** Labels of the services Connect recommended during the conversation (whitelisted). */
  recommended: string[];
  name: string;
  organisation: string;
  email: string;
  phone: string;
  /** "Email", "Phone" or "Either". */
  contactPreference: string;
  message: string;
  timescale: string;
  budget: string;
  /** School HR only: headcount and the published list-price estimate. */
  staff: number | null;
  estimate: string;
  /** School HR licence the visitor chose in the calculator, e.g. "School HR Standard". */
  plan: string;
  /** Free text (validated length), e.g. "Restaurant". */
  businessType: string;
  /** Whitelisted labels of features and needs recognised in the conversation. */
  features: string[];
  problems: string[];
  /** Path of the page the visitor was on, e.g. "/pricing". */
  page: string;
}

export function buildConnectEnquiryEmail(enquiry: ConnectEnquiry, submittedAt: Date) {
  const when = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Europe/London",
  }).format(submittedAt);

  const subject = `New CatchZone Enquiry — ${enquiry.service} — CatchZone Connect`;

  const rows: [string, string][] = [
    ["Name", enquiry.name],
    ["Business or organisation", enquiry.organisation || "Not provided"],
    ["Email", enquiry.email],
    ["Phone", enquiry.phone || "Not provided"],
    ["Preferred contact", enquiry.contactPreference],
    ["Selected service", enquiry.service],
  ];
  if (enquiry.businessType) rows.push(["Type of business", enquiry.businessType]);
  if (enquiry.plan) rows.push(["Licence", enquiry.plan]);
  if (enquiry.features.length) rows.push(["Features wanted", enquiry.features.join(" · ")]);
  if (enquiry.problems.length) rows.push(["Challenges mentioned", enquiry.problems.join(" · ")]);
  if (enquiry.recommended.length) rows.push(["Recommended in conversation", enquiry.recommended.join(" · ")]);
  if (enquiry.staff) rows.push(["Number of staff", String(enquiry.staff)]);
  if (enquiry.estimate) rows.push(["Published list-price estimate", enquiry.estimate]);
  rows.push(
    ["Preferred timescale", enquiry.timescale || "Not provided"],
    ["Indicative budget", enquiry.budget || "Not provided"],
    ["Enquiry source", "CatchZone Connect (website concierge)"],
    ["Page", enquiry.page ? `catchzone.co.uk${enquiry.page}` : "Not recorded"],
    ["Submitted", `${when} (UK time)`],
  );

  const text = [
    "New CatchZone enquiry from CatchZone Connect, the website concierge",
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    "Requirements:",
    enquiry.message || "Not provided (see the selected service and details above)",
    "",
    "Reply to this email to respond directly to the enquirer.",
  ].join("\n");

  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5">
<div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px">
<p style="margin:0;color:#0f766e;font-size:12px;letter-spacing:.12em;text-transform:uppercase;font-weight:700">New enquiry · CatchZone Connect</p>
<h1 style="margin:8px 0 4px;font-size:20px;color:#111827">${escapeHtml(enquiry.service)}</h1>
<p style="margin:0 0 20px;color:#6b7280">From ${escapeHtml(enquiry.name)}${enquiry.organisation ? `, ${escapeHtml(enquiry.organisation)}` : ""} via the CatchZone website concierge</p>
<table role="presentation" style="border-collapse:collapse;margin-bottom:16px">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#6b7280;vertical-align:top;white-space:nowrap">${escapeHtml(k)}</td><td style="padding:6px 0;color:#111827;font-weight:600">${escapeHtml(v)}</td></tr>`,
    )
    .join("")}</table>
<p style="margin:0 0 6px;color:#6b7280">Requirements</p>
<div style="white-space:pre-wrap;padding:14px 16px;background:#f9fafb;border-radius:8px;color:#111827">${escapeHtml(enquiry.message || "Not provided (see the selected service and details above)")}</div>
<p style="margin:20px 0 0;color:#6b7280;font-size:12px">Reply to this email to respond directly to ${escapeHtml(enquiry.name)}.</p>
</div></body></html>`;

  return { subject, text, html };
}
