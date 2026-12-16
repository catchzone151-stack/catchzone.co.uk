import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";
import { VillageFrontWaitlistForm } from "@/components/villagefront/VillageFrontWaitlistForm";

export const metadata: Metadata = pageMetadata({
  title: "Maple is Closing: Family Plans and VillageFront | CatchZone",
  description: "Maple's official site announced closure on 31 December 2026. Save your data and explore VillageFront, a planned family calendar and coordination app.",
  path: "/villagefront/maple",
  image: {
    url: "/villagefront/assets/share.jpg",
    width: 1200,
    height: 630,
    alt: "VillageFront wordmark with a soft illustrated village landscape",
  },
});

const breadcrumb = breadcrumbJsonLd([
  ["VillageFront", "/work/villagefront"],
  ["Moving from Maple", "/villagefront/maple"],
]);

const examples = [
  {
    src: "/villagefront/assets/app-today.webp",
    alt: "Fictional VillageFront Today screen example.",
    title: "Today",
  },
  {
    src: "/villagefront/assets/app-week.webp",
    alt: "Fictional VillageFront week-ahead screen example.",
    title: "Week ahead",
  },
  {
    src: "/villagefront/assets/app-card.webp",
    alt: "Fictional VillageFront emergency-card example.",
    title: "Care card",
  },
];

export default function VillageFrontMaplePage() {
  return (
    <main className="pt-32 pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumb) }} />
      <section className="border-b border-line pb-14">
        <div className="shell grid items-center gap-10 lg:grid-cols-[1fr_0.72fr]">
          <div>
            <p className="mono text-xs uppercase tracking-[0.24em] text-accent-cyan">A note for Maple families</p>
            <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold text-ink md:text-6xl">Maple is closing. Your family plans don’t have to.</h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted md:text-lg">
              Maple&rsquo;s official site announced that it will close on <strong>31 December 2026</strong>. If you use Maple, save or export the information you want to keep while you can still access it.
            </p>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-muted">
              VillageFront is being prepared as another place for shared family plans, messages, tasks and reminders. It is not a Maple product and is not available to download yet.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#updates" className="inline-flex min-h-12 items-center rounded-full bg-ink px-6 text-sm font-semibold text-void hover:bg-accent-cyan">Get one launch update</a>
              <Link href="/work/villagefront" className="inline-flex min-h-12 items-center rounded-full border border-line px-6 text-sm font-semibold text-ink hover:border-ink/40">See the full VillageFront overview</Link>
            </div>
          </div>
          <div className="overflow-hidden rounded-3xl border border-line bg-[#fbf8ef]">
            <Image src="/villagefront/assets/share.jpg" alt="VillageFront wordmark and illustrated homes and trees." width={1200} height={630} sizes="(min-width: 1024px) 42vw, 100vw" priority className="h-auto w-full" />
          </div>
        </div>
      </section>

      <section className="py-14 md:py-20">
        <div className="shell grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <p className="mono text-xs uppercase tracking-[0.22em] text-accent-cyan">Before Maple closes</p>
            <h2 className="mt-3 font-display text-2xl font-bold text-ink md:text-4xl">Save your data first.</h2>
            <ul className="mt-5 space-y-4 text-sm leading-relaxed text-ink-muted">
              <li>Save calendar and to-do details you may need later. Screenshots can help preserve the layout and context.</li>
              <li>Store important files somewhere you control, and check that the copies open.</li>
              <li>Keep a note of recurring plans, appointments and who is responsible for each item.</li>
            </ul>
          </div>
          <div className="rounded-3xl border border-line bg-surface p-6 md:p-8">
            <h2 className="font-display text-xl font-bold text-ink">No direct automatic Maple import</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              VillageFront cannot access or transfer your Maple account for you. If you choose to add a screenshot later, an AI-assisted feature may suggest dates or tasks as drafts. You review each suggestion and confirm it yourself before anything is added.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              The sample screens below are fictional examples, not real families or imported Maple data.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-surface py-14 md:py-20">
        <div className="shell">
          <h2 className="font-display text-2xl font-bold text-ink md:text-4xl">A preview of the planned experience</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {examples.map((example) => (
              <figure key={example.src} className="overflow-hidden rounded-3xl border border-line bg-void">
                <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                  <figcaption className="font-semibold text-ink">{example.title}</figcaption>
                  <span className="mono text-[10px] uppercase tracking-wide text-ink-faint">Fictional example</span>
                </div>
                <Image src={example.src} alt={example.alt} width={585} height={1266} sizes="(min-width: 768px) 30vw, 90vw" className="mx-auto max-h-[600px] w-auto object-contain" />
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section id="updates" className="scroll-mt-28 py-14 md:py-20">
        <div className="shell grid gap-8 lg:grid-cols-2">
          <div>
            <p className="mono text-xs uppercase tracking-[0.22em] text-accent-cyan">Android and iPhone launch in preparation</p>
            <h2 className="mt-3 font-display text-2xl font-bold text-ink md:text-4xl">Hear from us when it is ready.</h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">Request one email update. This does not create an account, reserve a place or start a trial. You can ask us to remove your request at any time.</p>
            <p className="mt-4 text-xs leading-relaxed text-ink-faint">This page is not affiliated with Maple. No official store badges or purchase links are shown because VillageFront has not launched.</p>
          </div>
          <VillageFrontWaitlistForm />
        </div>
      </section>

      <nav aria-label="VillageFront information" className="shell flex flex-wrap gap-x-5 gap-y-3 border-t border-line pt-6 text-sm text-ink-muted">
        <Link className="underline underline-offset-4 hover:text-ink" href="/work/villagefront">Full overview</Link>
        <Link className="underline underline-offset-4 hover:text-ink" href="/apps/villagefront/privacy">Privacy</Link>
        <Link className="underline underline-offset-4 hover:text-ink" href="/apps/villagefront/terms">Terms</Link>
        <Link className="underline underline-offset-4 hover:text-ink" href="/apps/villagefront/support">Support</Link>
        <Link className="underline underline-offset-4 hover:text-ink" href="/apps/villagefront/data-deletion">Data deletion</Link>
        <Link className="underline underline-offset-4 hover:text-ink" href="/apps/villagefront/pricing">Planned pricing</Link>
      </nav>
    </main>
  );
}
