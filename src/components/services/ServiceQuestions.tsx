import Link from "next/link";
import { formatPrice, offerById } from "@/data/pricing";

type Topic = "web" | "apps" | "systems";
const price = (id: string) => formatPrice(offerById(id)!.price);
const faqs: Record<Topic, { q: string; a: string }[]> = {
  web: [
    { q: "How much does a business website cost?", a: `CatchZone's Essential Business Website starts at ${price("essential-website").replace(/^From /i, "")}, and a Professional Bespoke Website starts at ${price("premium-website").replace(/^From /i, "")}. The final quotation depends on the pages, content, features and integrations you need.` },
    { q: "Can you improve my existing website rather than rebuild it?", a: `Yes. A Website Health Check costs ${price("website-health-check")} and helps identify improvements before you commit to a rebuild. We can discuss a targeted improvement package once we understand your existing site.` },
    { q: "Do you build websites for small businesses in London?", a: "CatchZone Ltd is a London-based software company. We build essential and bespoke business websites, including mobile-friendly pages and enquiry journeys, and agree the scope with each customer." },
    { q: "Can a website connect to booking systems or customer portals?", a: "Yes, where the existing systems support the required access. We can build connected websites, booking workflows and customer portals; integration requirements are reviewed before quoting." },
    { q: "Will my website appear on Google and in AI search?", a: "We consider accessible page content, search-friendly structure and performance during development. Search engines and AI search services decide what they index, rank or cite, so no developer can guarantee a particular position." },
  ],
  apps: [
    { q: "How much does it cost to develop an app in the UK?", a: `CatchZone's scoped mobile app development starts at ${price("mobile-app").replace(/^From /i, "")}. Accounts, payments, integrations, offline functionality and other requirements affect the final quote.` },
    { q: "Can you build an app for both iPhone and Android?", a: "Yes. We build for iOS and Android, normally using a shared cross-platform codebase where appropriate, and test on both platforms." },
    { q: "Should my business use a mobile app or a web application?", a: "A web application may be suitable when users mainly need browser access. A mobile app may be preferable when app store distribution, notifications or device-specific features are important. We assess the actual user journeys before recommending either." },
    { q: "Who owns the Apple and Google developer accounts?", a: "The client owns and maintains their own developer accounts and pays the relevant store fees. CatchZone works through invited access and helps prepare standard submissions; Apple and Google control their review and approval decisions." },
    { q: "Can I start with an app idea rather than a technical specification?", a: "Yes. Describe the problem, intended users and essential features. We can help define the scope, design and architecture before agreeing a build." },
  ],
  systems: [
    { q: "How much does bespoke business software cost?", a: `CatchZone's custom business systems start at ${price("business-system").replace(/^From /i, "")}. A scoped web application starts at ${price("web-application").replace(/^From /i, "")}. The final price depends on workflows, user roles, data and integrations.` },
    { q: "Can you replace spreadsheets with a custom business system?", a: "Yes. We can design admin dashboards, structured databases and workflows around the way your team operates. We first assess which processes should be retained, simplified or automated." },
    { q: "Can you build a customer portal for my business?", a: "Yes. We build bespoke customer and client portals, with accounts, appropriate access permissions and workflows defined around the agreed requirements." },
    { q: "Can bespoke software integrate with our existing systems?", a: "We assess available APIs, permissions and data formats before committing to an integration. Compatibility and migration work depend on the systems involved." },
    { q: "Can you automate repetitive administration?", a: "Yes. We can review manual processes such as copying enquiry details, reminders and workflow handovers, then identify suitable automation while keeping people in control of decisions that need judgement." },
  ],
};

export function ServiceQuestions({ topic }: { topic: Topic }) {
  return (
    <section className="border-t border-line py-16 md:py-24" aria-labelledby="service-questions-title">
      <div className="shell max-w-4xl">
        <h2 id="service-questions-title" className="font-display text-2xl font-bold text-ink md:text-4xl">Frequently asked questions</h2>
        <div className="mt-8 divide-y divide-line border-y border-line">
          {faqs[topic].map(({ q, a }) => (
            <div key={q} className="py-5">
              <h3 className="font-display text-base font-semibold text-ink md:text-lg">{q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted md:text-base">{a}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-5 text-sm font-semibold text-accent-cyan">
          <Link href="/pricing">View current pricing</Link>
          <Link href="/work">Explore our work</Link>
          <Link href="/start-a-project">Discuss your project</Link>
        </div>
      </div>
    </section>
  );
}
