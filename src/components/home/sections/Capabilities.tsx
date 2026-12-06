import Link from "next/link";
import { Arrow, SectionHead } from "../ui";

/**
 * 02 What we engineer. Four bays, each with its own small dimensional
 * object built from DOM layers in CSS 3D (no extra WebGL context): a browser
 * that opens, phone layers, a dashboard over its data stack, and a
 * connected system. Hover or focus separates the layers.
 */

function BrowserObject() {
  return (
    <div className="cz-obj cz-obj--browser" aria-hidden="true">
      <div className="cz-obj__rig">
        <div className="cz-layer cz-layer--back" style={{ ["--z" as string]: "-60px" }}>
          <span className="cz-sk cz-sk--w60" />
          <span className="cz-sk cz-sk--w40" />
          <span className="cz-sk cz-sk--w80" />
        </div>
        <div className="cz-layer cz-win" style={{ ["--z" as string]: "0px" }}>
          <div className="cz-win__bar">
            <i />
            <i />
            <i />
            <span className="cz-win__url" />
          </div>
          <div className="cz-win__hero">
            <span className="cz-sk cz-sk--title" />
            <span className="cz-sk cz-sk--w70" />
            <span className="cz-pill" />
          </div>
          <div className="cz-win__grid">
            <span />
            <span />
            <span />
          </div>
        </div>
        <div className="cz-layer cz-chip-card" style={{ ["--z" as string]: "70px", ["--x" as string]: "62%", ["--y" as string]: "58%" }}>
          <span className="cz-dot" />
          <span className="cz-sk cz-sk--w70" />
        </div>
      </div>
    </div>
  );
}

function PhoneObject() {
  return (
    <div className="cz-obj cz-obj--phones" aria-hidden="true">
      <div className="cz-obj__rig">
        {[-80, -40, 0].map((z, i) => (
          <div key={z} className={`cz-layer cz-phone ${i === 2 ? "cz-phone--front" : ""}`} style={{ ["--z" as string]: `${z}px`, ["--i" as string]: i }}>
            <span className="cz-phone__island" />
            <span className="cz-sk cz-sk--w40" />
            <span className="cz-sk cz-sk--title" />
            <span className="cz-phone__card" />
            <span className="cz-phone__card cz-phone__card--alt" />
            <span className="cz-phone__tabs" />
          </div>
        ))}
      </div>
    </div>
  );
}

function PlatformObject() {
  return (
    <div className="cz-obj cz-obj--platform" aria-hidden="true">
      <div className="cz-obj__rig">
        {[0, 1, 2].map((i) => (
          <div key={i} className="cz-layer cz-slab" style={{ ["--z" as string]: `${-90 + i * 30}px`, ["--i" as string]: i }} />
        ))}
        <div className="cz-layer cz-dash" style={{ ["--z" as string]: "20px" }}>
          <div className="cz-dash__side">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="cz-dash__main">
            <div className="cz-dash__kpis">
              <span />
              <span />
              <span />
            </div>
            <div className="cz-dash__bars">
              {[48, 70, 56, 88, 64, 36].map((h, i) => (
                <span key={i} style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EcosystemObject() {
  const nodes = [
    { x: 50, y: 50, k: "hub" },
    { x: 16, y: 26, k: "n" },
    { x: 84, y: 22, k: "n" },
    { x: 88, y: 74, k: "n" },
    { x: 20, y: 80, k: "n" },
    { x: 52, y: 12, k: "n" },
  ];
  return (
    <div className="cz-obj cz-obj--eco" aria-hidden="true">
      <div className="cz-obj__rig">
        <svg className="cz-layer cz-eco__lines" style={{ ["--z" as string]: "0px" }} viewBox="0 0 100 100" preserveAspectRatio="none">
          {nodes.slice(1).map((n, i) => (
            <line key={i} x1="50" y1="50" x2={n.x} y2={n.y} />
          ))}
          <line x1="16" y1="26" x2="52" y2="12" />
          <line x1="84" y1="22" x2="88" y2="74" />
        </svg>
        {nodes.map((n, i) => (
          <span
            key={i}
            className={`cz-layer cz-eco__node ${n.k === "hub" ? "cz-eco__node--hub" : ""}`}
            style={{ ["--x" as string]: `${n.x}%`, ["--y" as string]: `${n.y}%`, ["--z" as string]: n.k === "hub" ? "60px" : `${20 + (i % 3) * 18}px` }}
          />
        ))}
      </div>
    </div>
  );
}

const BAYS = [
  {
    key: "web",
    title: "Websites and web applications",
    text: "Fast, accessible websites that turn visitors into enquiries, and web applications your customers sign in to and use every day.",
    links: [{ href: "/services/web", label: "Websites and web platforms" }],
    visual: <BrowserObject />,
  },
  {
    key: "apps",
    title: "Mobile apps",
    text: "iOS, Android and cross-platform apps with accounts, sync and offline support, published to the real app stores.",
    links: [{ href: "/services/apps", label: "Apps and digital products" }],
    visual: <PhoneObject />,
  },
  {
    key: "systems",
    title: "Business platforms",
    text: "Admin systems, portals and dashboards that replace spreadsheets, email chains and manual re-keying.",
    links: [{ href: "/services/systems", label: "Business systems" }],
    visual: <PlatformObject />,
  },
  {
    key: "eco",
    title: "Connected ecosystems",
    text: "Website, app, admin platform and data engineered together, so every part works from the same information.",
    links: [{ href: "#ecosystem", label: "See how it connects" }],
    visual: <EcosystemObject />,
  },
];

export function Capabilities() {
  return (
    <section id="what-we-engineer" className="cz-section cz-cap" aria-labelledby="cap-title">
      <div className="cz-shell">
        <SectionHead id="cap-title" title="What we engineer">
          <p>From your first customer-facing experience to the systems behind it, we build software around how your business works.</p>
          <Link href="/services" className="cz-link">
            All services <Arrow />
          </Link>
        </SectionHead>

        <ul className="cz-cap__bays" role="list">
          {BAYS.map((bay) => (
            <li key={bay.key} className={`cz-bay cz-bay--${bay.key}`}>
              <div className="cz-bay__stage">{bay.visual}</div>
              <div className="cz-bay__body">
                <h3 className="cz-h3">{bay.title}</h3>
                <p>{bay.text}</p>
                {bay.links.map((l) => (
                  <Link key={l.href} href={l.href} className="cz-link">
                    {l.label} <Arrow />
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
