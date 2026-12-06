import Link from "next/link";
import { HeroStage } from "./hero/HeroStage";

const SECTION_ID = "home-hero";

/**
 * 01 Hero. Copy, calls to action and the bypass links are semantic DOM and
 * usable at first paint. The architectural portal scene sits behind them:
 * a still render first, the live WebGL scene when the device can afford it.
 * The section is one viewport of copy plus a short natural-scroll chapter
 * in which the portal widens into the connected system (no scroll-jacking).
 */
export function HomeHero() {
  return (
    <section id={SECTION_ID} className="cz-hero" aria-labelledby="home-hero-title">
      <HeroStage sectionId={SECTION_ID} />

      <div className="cz-hero__copy cz-shell">
        <div className="cz-hero__text">
          <p className="cz-hero__eyebrow">CATCHZONE · DIGITAL PRODUCT &amp; ENGINEERING STUDIO</p>
          <h1 id="home-hero-title" className="cz-hero__title">
            Built for what&rsquo;s next.
          </h1>
          <p className="cz-hero__lede">
            We design and engineer exceptional websites, applications and connected business systems.
          </p>
          <div className="cz-hero__actions">
            <Link href="/start-a-project" className="cz-btn cz-btn--primary">
              Start a project
            </Link>
            <Link href="/work" className="cz-btn cz-btn--ghost">
              Explore our work
            </Link>
          </div>
        </div>

        <nav className="cz-hero__bypass" aria-label="Go straight to">
          <a href="#what-we-engineer">What we engineer</a>
          <Link href="/school-hr">School HR</Link>
          <Link href="/voice">CatchZone Voice</Link>
          <Link href="/pricing">Pricing</Link>
        </nav>
      </div>

      <div className="cz-hero__chapter cz-shell">
        <div className="cz-hero__chapter-text">
          <h2 className="cz-hero__chapter-title">The app is only the part your customers see.</h2>
          <p>
            Behind it sit the website that takes the booking, the dashboard your team works from, the database that
            keeps one version of the truth and the automations that send the reminders. We build all of it, so it
            works as one.
          </p>
        </div>
      </div>

      <p className="cz-hero__note">Illustrative interface</p>
    </section>
  );
}
