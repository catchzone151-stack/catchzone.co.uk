"use client";

import { useEffect, useRef, useState } from "react";
import { SectionHead } from "../ui";

/**
 * 08 From idea to launch. One artboard that changes state as the chapters
 * pass: a blueprint becomes a designed interface, then working software,
 * then a release. On wide screens the artboard stays in view while the
 * chapters scroll past (native scrolling); the chapter buttons jump to a
 * stage. On small screens and with reduced motion it is click-only.
 */

const STAGES = [
  { id: "idea", name: "Idea", title: "Discovery and needs", text: "We start with how your business runs today: who uses it, what slows them down and what has to happen for the project to be worth it." },
  { id: "design", name: "Design", title: "Interface and journeys", text: "We design the screens and journeys around those needs and test them with you before anything is built." },
  { id: "build", name: "Build", title: "Engineering and security", text: "We engineer the product, its data and its access controls, in short reviewed steps you can see working." },
  { id: "ship", name: "Ship", title: "Testing and release", text: "We test across devices, release it to your customers or the app stores, and agree how it will be supported." },
] as const;

type StageId = (typeof STAGES)[number]["id"];

function Artboard({ stage }: { stage: StageId }) {
  return (
    <div className="cz-art" data-stage={stage} aria-hidden="true">
      <div className="cz-art__grid" />
      <div className="cz-art__frame">
        <div className="cz-art__bar">
          <i />
          <i />
          <i />
        </div>
        <div className="cz-art__body">
          <div className="cz-art__nav">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="cz-art__main">
            <span className="cz-art__title" />
            <span className="cz-art__line" />
            <div className="cz-art__cards">
              <span className="cz-art__card" />
              <span className="cz-art__card" />
              <span className="cz-art__card" />
            </div>
            <div className="cz-art__chart">
              {[40, 64, 52, 80, 58, 70].map((h, i) => (
                <span key={i} style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="cz-art__notes">
        <span className="cz-art__note">Who books?</span>
        <span className="cz-art__note">What needs approval?</span>
        <span className="cz-art__note">Which reports matter?</span>
      </div>
      <div className="cz-art__code">
        <span>
          <b>✓</b> Access rules
        </span>
        <span>
          <b>✓</b> Automated tests
        </span>
        <span>
          <b>✓</b> Code review
        </span>
      </div>
      <div className="cz-art__ship">Released</div>
    </div>
  );
}

export function DevelopmentJourney() {
  const [stage, setStage] = useState<StageId>("idea");
  const [scrollDriven, setScrollDriven] = useState(false);
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    const update = () => setScrollDriven(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!scrollDriven) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = section.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const range = el.offsetHeight - window.innerHeight;
        const p = Math.min(0.999, Math.max(0, -r.top / Math.max(1, range)));
        const next = STAGES[Math.floor(p * STAGES.length)]?.id ?? "idea";
        setStage((s) => (s === next ? s : next));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [scrollDriven]);

  const choose = (id: StageId, index: number) => {
    setStage(id);
    const el = section.current;
    if (!scrollDriven || !el) return;
    const range = el.offsetHeight - window.innerHeight;
    const top = el.getBoundingClientRect().top + window.scrollY + range * ((index + 0.5) / STAGES.length);
    window.scrollTo({ top, behavior: "smooth" });
  };

  const current = STAGES.find((s) => s.id === stage) ?? STAGES[0];

  return (
    <section ref={section} className={`cz-section cz-journey ${scrollDriven ? "is-scroll" : ""}`} aria-labelledby="journey-title">
      <div className="cz-journey__sticky">
        <div className="cz-shell cz-journey__inner">
          <div className="cz-journey__copy">
            <SectionHead id="journey-title" title="From idea to launch" align="stack" />
            <ol className="cz-journey__steps">
              {STAGES.map((s, i) => (
                <li key={s.id}>
                  <button type="button" className={`cz-step ${s.id === stage ? "is-active" : ""}`} aria-current={s.id === stage ? "step" : undefined} onClick={() => choose(s.id, i)}>
                    <span className="cz-step__num">{String(i + 1).padStart(2, "0")}</span>
                    <span className="cz-step__name">{s.name}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="cz-journey__detail" aria-live="polite">
              <h3 className="cz-h3">{current.title}</h3>
              <p>{current.text}</p>
            </div>
          </div>
          <Artboard stage={stage} />
        </div>
      </div>
    </section>
  );
}
