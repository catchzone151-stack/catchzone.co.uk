import { products } from "@/data/products";

export interface NavLink {
  label: string;
  href: string;
}

/**
 * Main navigation: Services | Products | Work | Pricing | About. Services and
 * Products also open menus. `wideOnly` links join the desktop pill from
 * 1024px, where there is room beside the logo and Start a Project; they're
 * always in the mobile menu.
 */
export const primaryNav: (NavLink & { menu?: "products" | "services"; wideOnly?: boolean })[] = [
  { label: "Services", href: "/services", menu: "services" },
  { label: "Products", href: "/products", menu: "products" },
  { label: "Work", href: "/work" },
  { label: "Pricing", href: "/pricing", wideOnly: true },
  { label: "About", href: "/about" },
];

export const primaryCta: NavLink = {
  label: "Start a Project",
  href: "/start-a-project",
};

export interface ServiceMenuItem extends NavLink {
  index: string;
  description: string;
  /** Specialist pages inside the area. */
  children?: NavLink[];
}

/**
 * The service hierarchy, in priority order — used by the Services menu, the
 * mobile menu, the footer and the Services overview so they never disagree.
 */
export const servicesMenu: ServiceMenuItem[] = [
  {
    index: "01",
    label: "AI & Business Automation",
    href: "/services/ai-automation",
    description: "Assistants, receptionists, concierges and automated workflows.",
    children: [
      { label: "AI Website Assistants", href: "/services/ai-assistants" },
      { label: "AI Receptionists", href: "/services/ai-receptionists" },
      { label: "Digital Concierge", href: "/services/digital-concierge" },
    ],
  },
  {
    index: "02",
    label: "Websites & Digital Experiences",
    href: "/services/web",
    description: "Health checks, essential websites and bespoke digital experiences.",
  },
  {
    index: "03",
    label: "Maintenance & Support",
    href: "/services/maintenance",
    description: "Monthly care plans for websites and systems.",
  },
  {
    index: "04",
    label: "Business Platforms & Applications",
    href: "/services/systems",
    description: "Web apps, Android & iOS apps, platforms, dashboards and portals.",
    children: [{ label: "Android & iOS Apps", href: "/services/apps" }],
  },
  {
    index: "05",
    label: "Complete Digital Ecosystems",
    href: "/services#flagship",
    description: "Website, apps, systems and data — engineered as one.",
  },
];

export const footerColumns: { title: string; links: NavLink[] }[] = [
  {
    title: "Services",
    links: [
      { label: "AI & Business Automation", href: "/services/ai-automation" },
      { label: "AI Website Assistants", href: "/services/ai-assistants" },
      { label: "AI Receptionists", href: "/services/ai-receptionists" },
      { label: "Digital Concierge", href: "/services/digital-concierge" },
      { label: "Websites", href: "/services/web" },
      { label: "Maintenance & Support", href: "/services/maintenance" },
      { label: "Business Platforms", href: "/services/systems" },
      { label: "Android & iOS Apps", href: "/services/apps" },
      { label: "Complete Digital Ecosystems", href: "/services#flagship" },
    ],
  },
  {
    title: "Products",
    links: [
      ...products.map((p) => ({ label: p.name, href: p.href })),
      { label: "All Products", href: "/products" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Work", href: "/work" },
      { label: "Pricing", href: "/pricing" },
      { label: "About", href: "/about" },
      { label: "Careers", href: "/careers" },
      { label: "Privacy", href: "/privacy" },
    ],
  },
];
