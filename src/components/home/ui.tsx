import type { ReactNode } from "react";

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h9.5M8.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function External({ className = "" }: { className?: string }) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M5 3h6v6M11 3 3.5 10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Section heading: H2 with an optional intro set beside it on wide screens. */
export function SectionHead({ id, title, children, align = "split" }: { id: string; title: ReactNode; children?: ReactNode; align?: "split" | "stack" }) {
  return (
    <header className={`cz-head cz-head--${align}`}>
      <h2 id={id} className="cz-h2">
        {title}
      </h2>
      {children ? <div className="cz-head__intro">{children}</div> : null}
    </header>
  );
}
