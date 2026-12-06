import Link from "next/link";
import { TEAM } from "@/data/team";
import { TeamImage } from "@/components/team/TeamImage";
import { Arrow, SectionHead } from "../ui";

/* ------------------------------------------------------------------ */
/* 09 Why CatchZone                                                    */
/* ------------------------------------------------------------------ */

const PILLARS = [
  { title: "Clear scope and ownership", text: "A written scope before we build, one accountable team, and ownership of code and content agreed up front." },
  { title: "Thoughtful user experience", text: "Interfaces designed around the people who use them every day, then checked with them." },
  { title: "Secure engineering", text: "Access controls, careful handling of personal data and reviewed changes, built in from the first release." },
  { title: "Structured release and support", text: "Tested releases, a clear handover and support arrangements agreed before launch." },
];

export function WhyCatchZone() {
  return (
    <section className="cz-section cz-why" aria-labelledby="why-title">
      <div className="cz-shell">
        <SectionHead id="why-title" title="Engineered to work. Built to last.">
          <p>What you can expect on every project, whatever its size.</p>
          <div className="cz-why__links">
            <Link href="/about" className="cz-link">
              About CatchZone <Arrow />
            </Link>
            <Link href="/services" className="cz-link">
              Our services <Arrow />
            </Link>
          </div>
        </SectionHead>
        <ul className="cz-why__list" role="list">
          {PILLARS.map((p) => (
            <li key={p.title}>
              <h3 className="cz-h3">{p.title}</h3>
              <p>{p.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 10 Meet CatchZone                                                    */
/* ------------------------------------------------------------------ */

export function MeetCatchZone() {
  const founder = TEAM.find((t) => t.slug === "ahsan-hussain");
  const others = TEAM.filter((t) => t.slug !== "ahsan-hussain");
  const left = others.slice(0, 2);
  const right = others.slice(2);
  const Person = ({ p, lead = false }: { p: (typeof TEAM)[number]; lead?: boolean }) => (
    <li className={`cz-person ${lead ? "cz-person--lead" : ""}`}>
      <div className="cz-person__art">
        <TeamImage slug={p.slug} kind="sculpture" alt="" sizes={lead ? "(min-width: 1024px) 360px, 60vw" : "(min-width: 1024px) 200px, 40vw"} />
      </div>
      <p className="cz-person__name">{p.name}</p>
      <p className="cz-person__role">{p.role}</p>
    </li>
  );
  return (
    <section className="cz-section cz-team" aria-labelledby="team-title">
      <div className="cz-shell">
        <SectionHead id="team-title" title="The people and disciplines behind the build" align="stack">
          <p>Five disciplines, one team. Daniel Reed, Natasha and Oliver Bennett are CatchZone&rsquo;s digital specialist identities for engineering, design and quality. The artwork is stylised, not photographic.</p>
        </SectionHead>
        <ul className="cz-team__row" role="list">
          {left.map((p) => (
            <Person key={p.slug} p={p} />
          ))}
          {founder ? <Person p={founder} lead /> : null}
          {right.map((p) => (
            <Person key={p.slug} p={p} />
          ))}
        </ul>
        <div className="cz-team__cta">
          <Link href="/about#team" className="cz-btn cz-btn--ghost">
            Meet CatchZone <Arrow />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 11 Closing CTA                                                       */
/* ------------------------------------------------------------------ */

export function ClosingCta() {
  return (
    <section className="cz-section cz-close" aria-labelledby="close-title">
      <div className="cz-close__lines" aria-hidden="true">
        <svg viewBox="0 0 1200 400" preserveAspectRatio="none">
          <path d="M0 300 C 260 300, 340 120, 600 120 S 940 300, 1200 260" />
          <path d="M0 340 C 300 340, 380 180, 600 180 S 900 330, 1200 320" />
          <path d="M0 220 C 240 240, 420 60, 600 60 S 980 220, 1200 180" />
        </svg>
      </div>
      <div className="cz-shell cz-close__inner">
        <h2 id="close-title" className="cz-close__title">
          Start something extraordinary.
        </h2>
        <p className="cz-close__line">Tell us what you want to build. We&rsquo;ll help shape the next step.</p>
        <div className="cz-close__actions">
          <Link href="/start-a-project" className="cz-btn cz-btn--primary">
            Start a project <Arrow />
          </Link>
          <Link href="/pricing" className="cz-btn cz-btn--ghost">
            See pricing
          </Link>
        </div>
        <p className="cz-close__products">
          Looking for one of our products? <Link href="/school-hr">School HR</Link> or <Link href="/voice">CatchZone Voice</Link>.
        </p>
      </div>
    </section>
  );
}
