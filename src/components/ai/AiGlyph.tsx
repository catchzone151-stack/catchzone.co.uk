/** Small line glyphs for the AI & automation services — abstract, no robots or chat bubbles. */
export type AiGlyphId = "assistant" | "receptionist" | "concierge" | "automation" | "review" | "integration";

export function AiGlyph({ id, className }: { id: AiGlyphId; className?: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      {id === "assistant" && (
        <g {...common}>
          <rect x="4" y="6" width="24" height="17" rx="3" />
          <path d="M9 12h9M9 16.5h14" />
          <path d="M11 23l-2.5 4 6-4" />
          <circle cx="23.5" cy="12" r="1.3" fill="currentColor" stroke="none" />
        </g>
      )}
      {id === "receptionist" && (
        <g {...common}>
          <path d="M8.5 5.5c1.6-.9 3.3.2 3.9 1.9l.8 2.4c.4 1.1-.1 2.2-1 2.9l-1.3 1c1 2.4 2.8 4.3 5.2 5.4l1-1.3c.7-.9 1.9-1.3 2.9-.9l2.4.9c1.7.6 2.7 2.3 1.8 3.9-1.2 2.2-3.6 3.3-6 2.6C11.4 24.7 7 20.3 5.3 14.6c-.6-2.4.4-4.9 2.6-6" />
          <path d="M20 5.5a6.5 6.5 0 0 1 6.5 6.5M20 9.5a2.5 2.5 0 0 1 2.5 2.5" />
        </g>
      )}
      {id === "concierge" && (
        <g {...common}>
          <circle cx="16" cy="16" r="11" />
          <circle cx="16" cy="16" r="6.5" strokeDasharray="3 2.4" />
          <circle cx="16" cy="16" r="1.8" fill="currentColor" stroke="none" />
          <path d="M16 3v3M16 26v3M3 16h3M26 16h3" />
        </g>
      )}
      {id === "automation" && (
        <g {...common}>
          <rect x="3.5" y="5" width="8" height="6" rx="1.5" />
          <rect x="20.5" y="13" width="8" height="6" rx="1.5" />
          <rect x="3.5" y="21" width="8" height="6" rx="1.5" />
          <path d="M11.5 8h3.5a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1.5M11.5 24h3.5a2 2 0 0 0 2-2v-4" />
        </g>
      )}
      {id === "review" && (
        <g {...common}>
          <rect x="6" y="4" width="17" height="23" rx="2.5" />
          <path d="M10.5 10h8M10.5 14.5h8M10.5 19h4" />
          <circle cx="22" cy="22" r="4.5" />
          <path d="M25.2 25.2l3 3" />
        </g>
      )}
      {id === "integration" && (
        <g {...common}>
          <circle cx="8" cy="8" r="3.5" />
          <circle cx="24" cy="8" r="3.5" />
          <circle cx="16" cy="24" r="3.5" />
          <path d="M11.5 8h9M10 11l4.3 9.8M22 11l-4.3 9.8" />
        </g>
      )}
    </svg>
  );
}
