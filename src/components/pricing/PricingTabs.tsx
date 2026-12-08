"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { readHash } from "@/lib/pricingHash";

export interface PricingTab {
  /** Panel element id (also the category anchor). */
  anchor: string;
  label: string;
}

/**
 * Category navigation for /pricing.
 *
 * Without JavaScript (and before hydration) this is a row of jump links and
 * every category panel is visible. Once hydrated it becomes an ARIA tablist:
 * one panel at a time, arrow/Home/End keys, and any deep link — a category
 * (#care-plans) or an individual price (#essential-care, used by CatchZone
 * Connect) — selects the right tab and scrolls to the item.
 *
 * Choosing a category (click, tap or keyboard) brings the start of that
 * category to just below the fixed site header and this sticky tab bar —
 * both measured live, so it stays right at every breakpoint — with a smooth
 * scroll unless the visitor prefers reduced motion.
 */

export function PricingTabs({ tabs }: { tabs: PricingTab[] }) {
  const [enhanced, setEnhanced] = useState(false);
  const [active, setActive] = useState(tabs[0]!.anchor);
  const tabRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const barRef = useRef<HTMLDivElement>(null);

  /** Scrolls `el` to sit just below the header and the (stuck) tab bar. */
  const scrollBelowBar = useCallback((el: HTMLElement, gap = 8) => {
    const bar = barRef.current;
    const offset = bar ? (parseFloat(getComputedStyle(bar).top) || 0) + bar.getBoundingClientRect().height : 140;
    const y = Math.max(0, window.scrollY + el.getBoundingClientRect().top - offset - gap);
    if (Math.abs(y - window.scrollY) < 2) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: y, behavior: (reduce ? "instant" : "smooth") as ScrollBehavior });
  }, []);

  const panels = useCallback(
    () => tabs.map((t) => document.getElementById(t.anchor)).filter((el): el is HTMLElement => Boolean(el)),
    [tabs],
  );

  // Show only the active panel and wire up tabpanel semantics.
  useEffect(() => {
    if (!enhanced) return;
    for (const panel of panels()) {
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", `tab-${panel.id}`);
      panel.setAttribute("tabindex", "-1");
      panel.hidden = panel.id !== active;
    }
  }, [enhanced, active, panels]);

  // Restore every panel if this component ever unmounts.
  useEffect(
    () => () => {
      for (const panel of panels()) panel.hidden = false;
    },
    [panels],
  );

  /** Selects the tab containing `hash` (a panel or anything inside one) and scrolls to it. */
  const followHash = useCallback(
    (hash: string, scroll: boolean) => {
      const id = readHash(hash);
      if (!id) return false;
      const target = document.getElementById(id);
      const panel = target?.closest<HTMLElement>("[data-pricing-panel]");
      if (!target || !panel) return false;
      setActive(panel.id);
      if (scroll) {
        requestAnimationFrame(() => {
          // Hide the other panels first so the measurement matches the final layout.
          for (const p of panels()) p.hidden = p !== panel;
          scrollBelowBar(target, target === panel ? 8 : 24);
        });
      }
      return true;
    },
    [scrollBelowBar, panels],
  );

  useEffect(() => {
    setEnhanced(true);
    followHash(window.location.hash, true);
    const onHash = () => followHash(window.location.hash, true);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [followHash]);

  function select(index: number, focus: boolean) {
    const tab = tabs[(index + tabs.length) % tabs.length]!;
    setActive(tab.anchor);
    // Keep the address in step so the view can be shared — without adding history entries.
    history.replaceState(null, "", `#${tab.anchor}`);
    if (focus) tabRefs.current[(index + tabs.length) % tabs.length]?.focus({ preventScroll: true });
    // Show the new panel straight away so it can be measured, then bring its start into view.
    const panel = document.getElementById(tab.anchor);
    if (panel) {
      for (const p of panels()) p.hidden = p !== panel;
      requestAnimationFrame(() => scrollBelowBar(panel));
    }
  }

  function onKeyDown(e: React.KeyboardEvent, index: number) {
    const keys: Record<string, number> = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 };
    if (e.key in keys) {
      e.preventDefault();
      select(keys[e.key]!, true);
    }
  }

  return (
    <div ref={barRef} data-pricing-tabs className="sticky top-20 z-20 -mx-[var(--shell-pad)] border-y border-line bg-void/85 px-[var(--shell-pad)] backdrop-blur-md">
      <div
        role={enhanced ? "tablist" : undefined}
        aria-label={enhanced ? "Pricing categories" : undefined}
        className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto py-2.5"
      >
        {tabs.map((tab, i) => {
          const selected = enhanced && tab.anchor === active;
          return (
            <a
              key={tab.anchor}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              id={`tab-${tab.anchor}`}
              href={`#${tab.anchor}`}
              role={enhanced ? "tab" : undefined}
              aria-selected={enhanced ? selected : undefined}
              aria-controls={enhanced ? tab.anchor : undefined}
              tabIndex={enhanced ? (selected ? 0 : -1) : undefined}
              onClick={(e) => {
                if (!enhanced) return;
                e.preventDefault();
                select(i, false);
              }}
              onKeyDown={(e) => enhanced && onKeyDown(e, i)}
              className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                selected ? "bg-ink text-void" : "text-ink-muted hover:bg-white/[0.06] hover:text-ink"
              }`}
            >
              {tab.label}
            </a>
          );
        })}
      </div>
    </div>
  );
}
