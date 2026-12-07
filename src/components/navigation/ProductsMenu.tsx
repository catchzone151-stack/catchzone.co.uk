"use client";

import Link from "next/link";
import { products } from "@/data/products";
import { ProductLogo } from "@/components/brand/ProductLogo";
import { NavMenu } from "@/components/navigation/NavMenu";

/** Desktop "Products" navigation item: the link opens /products; the chevron shows both products. */
export function ProductsMenu({ active, pathname }: { active: boolean; pathname: string }) {
  return (
    <NavMenu
      label="Products"
      href="/products"
      menuId="products-menu"
      buttonLabel="Show products"
      active={active}
      pathname={pathname}
      panelClassName="left-1/2 w-[460px] -translate-x-1/2"
    >
      <div className="flex items-center justify-between px-3 pb-1 pt-2">
        <p className="mono text-[11px] uppercase tracking-[0.2em] text-ink-faint">CatchZone Products</p>
        <Link
          href="/products"
          className="rounded-full px-2 py-1 text-xs font-semibold text-accent-cyan transition-colors hover:text-ink"
        >
          All products <span aria-hidden="true">→</span>
        </Link>
      </div>
      <ul className="mt-1 space-y-1">
        {products.map((p) => {
          const current = pathname === p.href || pathname.startsWith(`${p.href}/`);
          return (
            <li key={p.slug}>
              <Link
                href={p.href}
                aria-current={current ? "page" : undefined}
                className={`group grid grid-cols-[132px_1fr] items-center gap-4 rounded-xl border p-3 transition-colors ${
                  current
                    ? "border-accent-cyan/25 bg-accent-cyan/[0.06]"
                    : "border-transparent hover:border-white/10 hover:bg-white/[0.04]"
                }`}
              >
                <span className="flex h-14 items-center justify-center rounded-lg bg-void/60 px-2 ring-1 ring-white/5 light:bg-void">
                  <ProductLogo
                    product={p.slug}
                    size="small"
                    decorative
                    className={p.slug === "voice" ? "h-auto w-[112px]" : "h-12 w-auto"}
                  />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-ink">{p.name}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-ink-muted">{p.summary}</span>
                  <span className="mono mt-1.5 block text-[10px] uppercase tracking-[0.16em] text-accent-cyan/90">
                    {p.status}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </NavMenu>
  );
}
