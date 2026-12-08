"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

const NAV_MENU_OPEN = "cz-navmenu-open";
import { AnimatePresence, motion } from "motion/react";

/**
 * Desktop navigation item with a menu (disclosure pattern), shared by
 * Services and Products:
 * - the label is a normal link to the overview page;
 * - the chevron button toggles the menu;
 * - a mouse hover opens it too (touch never relies on hover);
 * - Escape closes it and returns focus to the button; it also closes when
 *   focus or the pointer leaves, and on route change.
 */
export function NavMenu({
  label,
  href,
  menuId,
  buttonLabel,
  active,
  pathname,
  panelClassName,
  children,
}: {
  label: string;
  href: string;
  menuId: string;
  /** Accessible name for the chevron button, e.g. "Show products". */
  buttonLabel: string;
  active: boolean;
  pathname: string;
  /** Width and horizontal placement of the menu panel. */
  panelClassName: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const hoverTimer = useRef<number | undefined>(undefined);

  const close = useCallback((returnFocus = false) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  // Desktop menus are mutually exclusive: opening Services closes Products and vice versa.
  useEffect(() => {
    const onOther = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== menuId) {
        window.clearTimeout(hoverTimer.current);
        setOpen(false);
      }
    };
    window.addEventListener(NAV_MENU_OPEN, onOther);
    return () => window.removeEventListener(NAV_MENU_OPEN, onOther);
  }, [menuId]);
  useEffect(() => {
    if (open) window.dispatchEvent(new CustomEvent(NAV_MENU_OPEN, { detail: menuId }));
  }, [open, menuId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(true);
    };
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, close]);

  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);

  const hover = (next: boolean) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setOpen(next), next ? 90 : 180);
  };

  return (
    <div
      ref={wrapRef}
      className="relative"
      onPointerEnter={hover(true)}
      onPointerLeave={hover(false)}
      onBlur={(e) => {
        if (!wrapRef.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <div className="relative flex items-center rounded-full">
        {active && (
          <span
            className="absolute inset-0 rounded-full border border-accent-cyan/25 bg-accent-cyan/10"
            aria-hidden="true"
          />
        )}
        <Link
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={`relative rounded-full py-2 pl-2.5 pr-0.5 text-sm font-medium transition-colors duration-300 lg:pl-4 lg:pr-1 ${
            active || open ? "text-ink" : "text-ink-muted hover:text-ink"
          }`}
        >
          {label}
        </Link>
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={buttonLabel}
          onClick={() => setOpen((v) => !v)}
          className={`relative mr-0.5 flex h-8 w-7 items-center justify-center lg:mr-1 rounded-full transition-colors ${
            active || open ? "text-ink" : "text-ink-muted hover:text-ink"
          }`}
        >
          <svg
            viewBox="0 0 12 12"
            className={`h-3 w-3 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          >
            <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <AnimatePresence>
        {open && (
          // Positioning wrapper (CSS transform) + animated panel (motion transform).
          <div id={menuId} className={`absolute top-full z-10 pt-3 ${panelClassName}`}>
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="product-contrast overflow-hidden rounded-2xl border border-white/10 bg-surface/95 p-2 shadow-[0_30px_60px_-25px_rgba(0,0,0,0.7)] backdrop-blur-xl light:bg-surface-raised/95 light:shadow-[0_30px_60px_-30px_rgba(14,17,22,0.35)]"
            >
              {children}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
