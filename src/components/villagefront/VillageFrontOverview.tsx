import Image from "next/image";
import Link from "next/link";
import { jsonLd, SITE_URL, breadcrumbJsonLd } from "@/lib/seo";
import { VillageFrontWaitlistForm } from "@/components/villagefront/VillageFrontWaitlistForm";

const sections = [
  {
    title: "One shared picture of today",
    items: [
      "A Today view and shared calendar bring family events and reminders together.",
      "Capture photos, screenshots, PDFs, typed notes and forwarded emails in the Family Inbox.",
      "AI-assisted extraction can suggest dates and tasks as drafts. A person reviews and confirms every suggestion before it is added.",
    ],
  },
  {
    title: "The practical work, shared",
    items: [
      "Create tasks, shared lists, reminders and recurring routines.",
      "Assign responsibility, see unclaimed jobs, hand work over and review the week ahead.",
      "Use Villages and People to organise households, send invitations and choose access by role or selected person.",
    ],
  },
  {
    title: "Useful help with clear boundaries",
    items: [
      "Send a time-limited link for one job to a helper who does not have the app; the link does not open the rest of a Village.",
      "Optionally coordinate care with emergency contacts, medication reminders and records. These tools do not provide medical advice.",
      "Keep documents together and set expiry reminders. Notification and privacy controls help people choose what they receive and share.",
    ],
  },
];

const screenshots = [
  {
    src: "/villagefront/assets/app-today.webp",
    alt: "Fictional VillageFront Today screen with a shared reminder and family events.",
    title: "Today",
  },
  {
    src: "/villagefront/assets/app-week.webp",
    alt: "Fictional VillageFront week-ahead screen showing unclaimed jobs and responsibility handover.",
    title: "Week ahead",
  },
  {
    src: "/villagefront/assets/app-card.webp",
    alt: "Fictional VillageFront care card example with emergency contacts and medication information.",
    title: "Care and emergency card",
  },
];

const softwareAppJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "VillageFront",
  description: "A planned shared calendar, family inbox and household coordination app from CatchZone.",
  applicationCategory: "LifestyleApplication",
  publisher: { "@type": "Organization", "@id": `${SITE_URL}/#organization` },
  url: `${SITE_URL}/work/villagefront`,
};

export function VillageFrontOverview() {
  const breadcrumbs = breadcrumbJsonLd([["Work", "/work"], ["VillageFront", "/work/villagefront"]]);
  return (
    <div className="pt-32 pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(softwareAppJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs) }} />

      <section className="border-b border-line pb-16">
        <div className="shell">
          <p className="mono text-xs uppercase tracking-[0.25em] text-accent-cyan">CatchZone product · launch in preparation</p>
          <div className="mt-6 grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <h1 className="max-w-2xl font-display text-4xl font-bold text-ink md:text-6xl">A calmer way to organise family life.</h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-muted md:text-lg">
                VillageFront is being prepared as one shared place for family plans, everyday jobs, helpful reminders and optional care coordination.
              </p>
              <p className="mt-5 max-w-xl text-sm leading-relaxed text-ink-muted">
                Android and iPhone launch is in preparation. There are no live store listings, purchases or trials to start yet.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href="#launch-updates" className="inline-flex min-h-12 items-center rounded-full bg-ink px-6 text-sm font-semibold text-void transition-colors hover:bg-accent-cyan">Get a launch update</a>
                <Link href="/villagefront/maple" className="inline-flex min-h-12 items-center rounded-full border border-line px-6 text-sm font-semibold text-ink transition-colors hover:border-ink/40">Maple transition information</Link>
              </div>
            </div>
            <div className="overflow-hidden rounded-3xl border border-line bg-[#fbf8ef] p-2">
              <Image
                src="/villagefront/assets/share.jpg"
                alt="VillageFront wordmark and illustrated village of homes and trees."
                width={1200}
                height={630}
                priority
                sizes="(min-width: 1024px) 55vw, 100vw"
                className="h-auto w-full rounded-2xl"
              />
            </div>
          </div>
          <div className="mt-8 inline-flex flex-wrap items-center gap-x-3 gap-y-2 rounded-full border border-line px-4 py-2 text-xs text-ink-muted">
            <span className="font-semibold text-ink">Calendar integrations planned:</span>
            <span>Google Calendar</span><span aria-hidden="true">·</span>
            <span>Microsoft Outlook</span><span aria-hidden="true">·</span>
            <span>device calendars, where supported and authorised</span>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20">
        <div className="shell">
          <p className="mono text-xs uppercase tracking-[0.22em] text-accent-cyan">How it helps</p>
          <h2 className="mt-3 max-w-2xl font-display text-2xl font-bold text-ink md:text-4xl">Plans, people and follow-through in one place.</h2>
          <div className="mt-9 grid gap-5 lg:grid-cols-3">
            {sections.map((section, index) => (
              <article key={section.title} className="rounded-3xl border border-line bg-surface p-6 md:p-7">
                <p className="mono text-xs text-accent-cyan">0{index + 1}</p>
                <h3 className="mt-4 font-display text-xl font-bold text-ink">{section.title}</h3>
                <ul className="mt-5 space-y-4">
                  {section.items.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-relaxed text-ink-muted">
                      <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-cyan" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-surface py-16 md:py-20">
        <div className="shell">
          <div className="max-w-3xl">
            <p className="mono text-xs uppercase tracking-[0.22em] text-accent-cyan">Fictional examples</p>
            <h2 className="mt-3 font-display text-2xl font-bold text-ink md:text-4xl">A look at the screens being shaped.</h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">
              These concept screenshots use fictional people and details. They illustrate proposed interface patterns and are not real customer records or a claim that the app is available.
            </p>
          </div>
          <div className="mt-9 grid gap-6 md:grid-cols-3">
            {screenshots.map((screen) => (
              <figure key={screen.src} className="overflow-hidden rounded-3xl border border-line bg-void">
                <div className="flex min-h-16 items-center justify-between gap-4 border-b border-line px-5">
                  <figcaption className="font-display text-lg font-semibold text-ink">{screen.title}</figcaption>
                  <span className="mono text-[10px] uppercase tracking-wider text-ink-faint">Fictional example</span>
                </div>
                <Image
                  src={screen.src}
                  alt={screen.alt}
                  width={585}
                  height={1266}
                  sizes="(min-width: 768px) 30vw, 90vw"
                  className="mx-auto h-auto max-h-[620px] w-auto max-w-full object-contain"
                />
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20">
        <div className="shell grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="mono text-xs uppercase tracking-[0.22em] text-accent-cyan">Planned launch pricing</p>
            <h2 className="mt-3 font-display text-2xl font-bold text-ink md:text-4xl">Start with the free plan. Add room only if you need it.</h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-muted">
              These are planned UK reference prices, not a current offer. There is no checkout, guaranteed trial or live subscription yet.
            </p>
            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-line bg-surface p-5">
                <h3 className="font-display text-lg font-bold text-ink">Free · £0</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">One owned Village, up to 10 active members, 10 AI scans per UTC month and 500 MiB storage.</p>
              </div>
              <div className="rounded-2xl border border-accent-cyan/30 bg-accent-cyan/[0.04] p-5">
                <h3 className="font-display text-lg font-bold text-ink">Village Plus · planned</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">£4.99 monthly or £39.99 yearly reference pricing; up to three owned or sponsored active slots, 100 shared AI scans and 10 GiB shared storage.</p>
              </div>
            </div>
            <Link href="/apps/villagefront/pricing" className="mt-5 inline-flex min-h-11 items-center text-sm font-semibold text-accent-cyan underline underline-offset-4">See planned plan details</Link>
          </div>
          <div id="launch-updates" className="scroll-mt-28">
            <VillageFrontWaitlistForm />
          </div>
        </div>
      </section>

      <section className="border-t border-line pt-10">
        <div className="shell flex flex-wrap gap-x-6 gap-y-3 text-sm text-ink-muted">
          <Link className="underline underline-offset-4 hover:text-ink" href="/apps/villagefront/privacy">Privacy</Link>
          <Link className="underline underline-offset-4 hover:text-ink" href="/apps/villagefront/terms">Terms</Link>
          <Link className="underline underline-offset-4 hover:text-ink" href="/apps/villagefront/support">Support</Link>
          <Link className="underline underline-offset-4 hover:text-ink" href="/apps/villagefront/data-deletion">Data deletion</Link>
          <Link className="underline underline-offset-4 hover:text-ink" href="/apps/villagefront/pricing">Planned pricing</Link>
        </div>
      </section>
    </div>
  );
}
