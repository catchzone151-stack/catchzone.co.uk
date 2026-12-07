"use client";

/** Event the CatchZone Connect launcher listens for (see ConnectLauncher). */
export const CONNECT_OPEN_EVENT = "cz:connect-open";

export interface ConnectOpenDetail {
  /** Optional journey to start, e.g. "school-hr" — must be an allowlisted journey id. */
  journey?: string;
}

/**
 * Opens CatchZone Connect from anywhere on the page. It is a real button that
 * dispatches a window event, so pages stay server-rendered; if Connect hasn't
 * loaded yet the launcher picks the request up as soon as it mounts.
 */
export function OpenConnectButton({
  children,
  className,
  journey,
}: {
  children: React.ReactNode;
  className?: string;
  journey?: string;
}) {
  return (
    <button
      type="button"
      className={className}
      aria-haspopup="dialog"
      onClick={() => {
        const detail: ConnectOpenDetail = journey ? { journey } : {};
        (window as Window & { __czConnectPending?: ConnectOpenDetail }).__czConnectPending = detail;
        window.dispatchEvent(new CustomEvent<ConnectOpenDetail>(CONNECT_OPEN_EVENT, { detail }));
      }}
    >
      {children}
    </button>
  );
}
