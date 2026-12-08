"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * One consistent, accessible exclusive accordion for the whole site.
 *
 * Wrap a set of related native `<details>` elements (FAQs, pricing-card
 * details, School HR package information…). Inside the group:
 * - opening one item closes the item that was open — via the native
 *   `<details name>` grouping, with a script fallback for older browsers;
 * - clicking the open item closes it (native behaviour);
 * - when an item above collapses, the page is nudged so the heading the
 *   visitor just activated stays exactly where it was — no jump.
 *
 * Content stays in the server-rendered HTML (good for SEO and no-JS
 * visitors), and keyboard, focus and screen-reader behaviour remain the
 * browser's native `<summary>` semantics. A nested group, or a `<details>`
 * marked `data-accordion-independent`, is left alone.
 */
export function AccordionGroup({
  name,
  className,
  children,
}: {
  /** Unique per page and group, e.g. "pricing-faq". */
  name: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const own = () =>
      Array.from(root.querySelectorAll("details")).filter(
        (d) => d.closest("[data-accordion-group]") === root && !d.hasAttribute("data-accordion-independent"),
      );
    for (const d of own()) d.setAttribute("name", name);

    let anchor: { el: Element; top: number } | null = null;
    const onClick = (e: Event) => {
      const summary = (e.target as Element | null)?.closest?.("summary");
      if (!summary || summary.closest("[data-accordion-group]") !== root) return;
      anchor = { el: summary, top: summary.getBoundingClientRect().top };
    };
    // `toggle` does not bubble, so listen in the capture phase.
    const onToggle = (e: Event) => {
      const d = e.target;
      if (!(d instanceof HTMLDetailsElement) || d.closest("[data-accordion-group]") !== root) return;
      if (d.open) for (const other of own()) if (other !== d && other.open) other.open = false;
      const a = anchor;
      if (a && d.contains(a.el)) {
        anchor = null;
        requestAnimationFrame(() => {
          const delta = a.el.getBoundingClientRect().top - a.top;
          if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: "instant" as ScrollBehavior });
        });
      }
    };
    root.addEventListener("click", onClick, true);
    root.addEventListener("toggle", onToggle, true);
    return () => {
      root.removeEventListener("click", onClick, true);
      root.removeEventListener("toggle", onToggle, true);
    };
  }, [name]);

  return (
    <div ref={ref} data-accordion-group={name} className={className}>
      {children}
    </div>
  );
}
