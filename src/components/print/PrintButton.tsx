"use client";

/** Opens the browser's print dialog — "Save as PDF" there gives a downloadable copy. */
export function PrintButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      {children}
    </button>
  );
}
