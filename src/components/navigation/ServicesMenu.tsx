"use client";

import Link from "next/link";
import { servicesMenu } from "@/data/navigation";
import { NavMenu } from "@/components/navigation/NavMenu";

const isCurrent = (pathname: string, href: string) => {
  const path = href.split("#")[0]!;
  return !href.includes("#") && (pathname === path || pathname.startsWith(`${path}/`));
};

/**
 * Desktop "Services" navigation item: the link opens /services; the chevron
 * shows the service hierarchy in priority order (from `servicesMenu`, shared
 * with the mobile menu and footer).
 */
export function ServicesMenu({ active, pathname }: { active: boolean; pathname: string }) {
  return (
    <NavMenu
      label="Services"
      href="/services"
      menuId="services-menu"
      buttonLabel="Show services"
      active={active}
      pathname={pathname}
      // Left-aligned while the pill sits beside the logo (tablet), centred from 1024px.
      panelClassName="left-0 w-[520px] lg:left-1/2 lg:-translate-x-1/2"
    >
      <div className="flex items-center justify-between px-3 pb-1 pt-2">
        <p className="mono text-[11px] uppercase tracking-[0.2em] text-ink-faint">CatchZone Services</p>
        <span className="flex items-center gap-1">
          <Link href="/pricing" className="rounded-full px-2 py-1 text-xs font-semibold text-ink-muted transition-colors hover:text-ink">
            Pricing
          </Link>
          <Link href="/services" className="rounded-full px-2 py-1 text-xs font-semibold text-accent-cyan transition-colors hover:text-ink">
            All services <span aria-hidden="true">→</span>
          </Link>
        </span>
      </div>
      <ul className="mt-1 space-y-0.5">
        {servicesMenu.map((item) => {
          const current = isCurrent(pathname, item.href);
          return (
            <li key={item.href}>
              <div
                className={`rounded-xl border px-3 py-2.5 transition-colors ${
                  current ? "border-accent-cyan/25 bg-accent-cyan/[0.06]" : "border-transparent hover:border-white/10 hover:bg-white/[0.04]"
                }`}
              >
                <Link href={item.href} aria-current={current ? "page" : undefined} className="group grid grid-cols-[2rem_1fr] items-baseline gap-x-2">
                  <span className="mono text-[11px] text-accent-cyan/90" aria-hidden="true">
                    {item.index}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-ink group-hover:text-accent-cyan">{item.label}</span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-ink-muted">{item.description}</span>
                  </span>
                </Link>
                {item.children && (
                  <ul className="ml-10 mt-1.5 flex flex-wrap gap-x-3 gap-y-1" aria-label={`${item.label} pages`}>
                    {item.children.map((child) => {
                      const childCurrent = isCurrent(pathname, child.href);
                      return (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            aria-current={childCurrent ? "page" : undefined}
                            className={`text-[12.5px] font-medium transition-colors ${childCurrent ? "text-accent-cyan" : "text-ink-muted hover:text-ink"}`}
                          >
                            {child.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </NavMenu>
  );
}
