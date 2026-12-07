"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useScroll, useMotionValueEvent } from "motion/react";
import { primaryNav, primaryCta } from "@/data/navigation";
import { MobileNav } from "@/components/navigation/MobileNav";
import { ThemeToggle } from "@/components/navigation/ThemeToggle";
import { CompanyLogo } from "@/components/brand/CompanyLogo";
import { ProductsMenu } from "@/components/navigation/ProductsMenu";
import { ServicesMenu } from "@/components/navigation/ServicesMenu";
import { isProductsPath } from "@/data/products";
import { BookCallLink } from "@/components/booking/BookCallLink";

export function Nav() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 12);
  });

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header className="fixed inset-x-0 top-0 z-nav" data-no-print>
      <div
        className={`site-header-bar shell flex h-20 items-center justify-between transition-[background-color,border-color,backdrop-filter] duration-500 ${
          scrolled
            ? "border-b border-line bg-void/75 backdrop-blur-md"
            : "border-b border-transparent bg-transparent"
        }`}
      >
        {/* Approved CatchZone logo (vector), dark or light file per theme. Full logo
            from 640px; compact wordmark on small phones, where the slogan can't be read. */}
        <Link href="/" className="flex items-center" aria-label="CatchZone home">
          <span className="hidden sm:contents">
            <CompanyLogo className="h-[58px] w-auto md:h-[50px] lg:h-[64px]" />
          </span>
          <span className="contents sm:hidden">
            <CompanyLogo variant="compact" className="h-[26px] w-auto" />
          </span>
        </Link>

        {/* Centred from 1024px; between the logo and Start a Project on tablets (no overlap at 768px). */}
        <nav
          className="pointer-events-auto hidden items-center gap-0.5 rounded-full md:flex lg:absolute lg:left-1/2 lg:-translate-x-1/2 lg:gap-1 border border-white/10 bg-white/[0.03] px-1.5 py-1.5 backdrop-blur-md"
          aria-label="Primary"
        >
          {primaryNav.map((link) => {
            if (link.menu === "products") {
              return <ProductsMenu key={link.href} active={isProductsPath(pathname)} pathname={pathname} />;
            }
            if (link.menu === "services") {
              return (
                <ServicesMenu
                  key={link.href}
                  active={pathname === "/services" || pathname.startsWith("/services/")}
                  pathname={pathname}
                />
              );
            }
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative rounded-full px-2.5 py-2 text-sm font-medium lg:px-4 transition-colors duration-300 ${
                  link.wideOnly ? "hidden lg:block" : ""
                } ${
                  active
                    ? "text-ink"
                    : "text-ink-muted hover:text-ink"
                }`}
                aria-current={active ? "page" : undefined}
              >
                {active && (
                  <span
                    className="absolute inset-0 rounded-full border border-accent-cyan/25 bg-accent-cyan/10"
                    aria-hidden="true"
                  />
                )}
                <span className="relative">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 self-stretch md:gap-3">
          {/* Quiet secondary action; only rendered once the Cal.com event is configured. */}
          <BookCallLink
            event="intro"
            className="hidden px-2 py-2.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink xl:inline-block"
          >
            Book a Call
          </BookCallLink>
          <Link
            href={primaryCta.href}
            className="cta-breathe hidden whitespace-nowrap rounded-full border border-accent-cyan/30 bg-white/[0.02] px-4 py-2.5 text-sm md:px-3.5 lg:px-5 font-semibold text-ink transition-colors hover:border-accent-cyan hover:text-accent-cyan md:inline-block"
          >
            {primaryCta.label}
          </Link>

          <ThemeToggle className="self-stretch" />

          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/20 bg-white/[0.02] md:hidden"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileOpen((v) => !v)}
          >
            <span className="relative block h-3 w-4">
              <span
                className={`absolute left-0 top-0 h-px w-4 bg-ink transition-transform duration-300 ${mobileOpen ? "translate-y-1.5 rotate-45" : ""}`}
              />
              <span
                className={`absolute left-0 bottom-0 h-px w-4 bg-ink transition-transform duration-300 ${mobileOpen ? "-translate-y-1.5 -rotate-45" : ""}`}
              />
            </span>
          </button>
        </div>
      </div>

      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </header>
  );
}
