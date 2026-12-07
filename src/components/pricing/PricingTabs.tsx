"use client";

import { useCallback, useEffect, useRef, useState } from "react";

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
 */
export function PricingTabs({ tabs }: { tabs: PricingTab[] }) {
  const [enhanced, setEnhanced] = useState(false);
  const [active, setActive] = useState(tabs[0]!.anchor);
  const tabRefs = useRef<(HTMLAnchorElement | null)[]>([]);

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
      const id = decodeURIComponent(hash.replace(/^#/, ""));
      if (!id || !/^[a-z0-9-]{1,60}$/.test(id)) return false;
      const target = document.getElementById(id);
      const panel = target?.closest<HTMLElement>("[data-pricing-panel]");
      if (!target || !panel) return false;
      setActive(panel.id);
      if (scroll) {
        requestAnimationFrame(() => {
          panel.hidden = false;
          target.scrollIntoView({ block: "start" });
        });
      }
      return true;
    },
    [],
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
    if (focus) tabRefs.current[(index + tabs.length) % tabs.length]?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent, index: number) {
    const keys: Record<string, number> = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 };
    if (e.key in keys) {
      e.preventDefault();
      select(keys[e.key]!, true);
    }
  }

  return (
    <div className="sticky top-20 z-20 -mx-[var(--shell-pad)] border-y border-line bg-void/85 px-[var(--shell-pad)] backdrop-blur-md">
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
