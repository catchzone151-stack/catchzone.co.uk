"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { enquiryHref, serviceById } from "@/data/pricing";
import { Arrow, SectionHead } from "../ui";

/**
 * 06 Flagship ecosystem. A central architecture diagram: every node is a
 * real button; choosing one lights its connections and explains what that
 * part does for the business. The same content is available as a plain list.
 */

interface Node {
  id: string;
  label: string;
  x: number;
  y: number;
  benefit: string;
  links: string[];
}

const NODES: Node[] = [
  { id: "website", label: "Website", x: 14, y: 22, benefit: "Customers find you, understand what you offer and book or enquire, and every enquiry lands in the same system your team uses.", links: ["backend"] },
  { id: "app", label: "Customer app", x: 50, y: 9, benefit: "Customers manage bookings, orders or accounts themselves, with their data in sync across phone and web.", links: ["backend"] },
  { id: "admin", label: "Admin platform", x: 86, y: 22, benefit: "Your team works from one dashboard: approvals, schedules, customers and reporting, without spreadsheets.", links: ["backend"] },
  { id: "backend", label: "Backend and API", x: 50, y: 50, benefit: "The rules of your business in one place, with access controls deciding who can see and change what.", links: ["website", "app", "admin", "database", "automation", "integrations"] },
  { id: "database", label: "Database", x: 18, y: 80, benefit: "One version of the truth. No re-keying between systems, and the history of every change is kept.", links: ["backend"] },
  { id: "automation", label: "Automations", x: 50, y: 92, benefit: "Reminders, confirmations and routine follow-ups go out on time without anyone remembering to send them.", links: ["backend"] },
  { id: "integrations", label: "Integrations", x: 82, y: 80, benefit: "Connects to the tools you already rely on, such as payments, email and calendars, as agreed for your project.", links: ["backend"] },
];

export function EcosystemMap() {
  const [active, setActive] = useState("backend");
  const panelId = useId();
  const node = NODES.find((n) => n.id === active) ?? NODES[3]!;
  const eco = serviceById("complete-ecosystem");
  const lit = new Set([node.id, ...node.links]);

  return (
    <section id="ecosystem" className="cz-section cz-eco" aria-labelledby="eco-title">
      <div className="cz-shell">
        <SectionHead id="eco-title" title="One connected digital ecosystem">
          <p>Your website, app, admin platform and data, engineered to work together. Choose a part to see what it does for the business.</p>
        </SectionHead>

        <div className="cz-eco__layout">
          <div className="cz-eco__map">
            <svg className="cz-eco__svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {NODES.filter((n) => n.id !== "backend").map((n) => {
                const on = lit.has(n.id) && lit.has("backend");
                return <path key={n.id} d={`M50 50 L${n.x} ${n.y}`} className={on ? "is-on" : ""} vectorEffect="non-scaling-stroke" />;
              })}
            </svg>
            <ul className="cz-eco__nodes" role="list">
              {NODES.map((n) => (
                <li key={n.id} style={{ left: `${n.x}%`, top: `${n.y}%` }}>
                  <button
                    type="button"
                    className={`cz-node ${n.id === "backend" ? "cz-node--hub" : ""} ${n.id === active ? "is-active" : lit.has(n.id) ? "is-linked" : ""}`}
                    aria-pressed={n.id === active}
                    aria-controls={panelId}
                    onClick={() => setActive(n.id)}
                  >
                    {n.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="cz-eco__side">
            <div id={panelId} className="cz-eco__panel" aria-live="polite">
              <h3 className="cz-h3">{node.label}</h3>
              <p>{node.benefit}</p>
            </div>
            {eco ? (
              <div className="cz-eco__price">
                <p className="cz-eco__from">
                  From <strong>£{eco.from.toLocaleString("en-GB")}</strong>
                </p>
                <p className="cz-eco__note">{eco.note}</p>
                <div className="cz-eco__actions">
                  <Link href={enquiryHref(["complete-ecosystem"])} className="cz-btn cz-btn--primary">
                    Plan your ecosystem <Arrow />
                  </Link>
                  <Link href={`/pricing#${eco.anchor}`} className="cz-link">
                    What&rsquo;s included <Arrow />
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
