import Image from "next/image";
import Link from "next/link";
import { PrintButton } from "@/components/print/PrintButton";

/**
 * Shared frame for the printable product overviews. On screen: a toolbar
 * (back link + print / save as PDF) above a light "paper" sheet, in either
 * theme. In print: only the sheet, on A4, without site chrome.
 */
export function OverviewSheet({
  backHref,
  backLabel,
  logo,
  title,
  subtitle,
  updated,
  children,
}: {
  backHref: string;
  backLabel: string;
  logo: { src: string; width: number; height: number; alt: string };
  title: string;
  subtitle: string;
  /** Human-readable date the overview content was last reviewed. */
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="print-page-pad pb-20 pt-24 md:pt-28">
      <div className="shell" data-no-print>
        <div className="mx-auto flex max-w-[860px] flex-wrap items-center justify-between gap-3 pb-5">
          <Link href={backHref} className="inline-flex min-h-[44px] items-center text-sm font-semibold text-ink-muted hover:text-ink">
            <span aria-hidden="true" className="mr-1.5">
              ←
            </span>
            {backLabel}
          </Link>
          <PrintButton className="min-h-[44px] rounded-full bg-ink px-5 text-sm font-semibold text-void transition-colors hover:bg-accent-cyan">
            Print or save as PDF
          </PrintButton>
        </div>
      </div>
      <div className="shell">
        <article className="paper-sheet mx-auto max-w-[860px] rounded-2xl border border-line p-7 shadow-[0_40px_90px_-50px_rgba(0,0,0,0.6)] sm:p-12">
          <header className="flex flex-col gap-5 border-b border-line pb-7 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Image src={logo.src} width={logo.width} height={logo.height} alt={logo.alt} className="h-auto w-[200px]" priority />
              <h1 className="mt-5 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">{title}</h1>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-muted">{subtitle}</p>
            </div>
            <p className="mono shrink-0 text-[11px] uppercase tracking-[0.18em] text-ink-faint">Updated {updated}</p>
          </header>
          {children}
          <footer className="mt-10 flex flex-col gap-1 border-t border-line pt-6 text-xs leading-relaxed text-ink-muted sm:flex-row sm:justify-between">
            <span>CatchZone Ltd · Company registered in England &amp; Wales · 124-128 City Road, London EC1V 2NX</span>
            <span>info@catchzone.co.uk · catchzone.co.uk</span>
          </footer>
        </article>
      </div>
    </div>
  );
}

/** A titled block inside an overview sheet. */
export function OverviewSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="print-avoid-break mt-8">
      <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
      <div className="mt-3 text-sm leading-relaxed text-ink-muted">{children}</div>
    </section>
  );
}

/** Compact bullet list for overview sheets. */
export function OverviewList({ items, columns = 1 }: { items: string[]; columns?: 1 | 2 }) {
  return (
    <ul className={`grid gap-x-8 gap-y-1.5 ${columns === 2 ? "sm:grid-cols-2" : ""}`}>
      {items.map((item) => (
        <li key={item} className="flex gap-2.5">
          <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent-cyan" aria-hidden="true" />
          <span className="text-ink">{item}</span>
        </li>
      ))}
    </ul>
  );
}
