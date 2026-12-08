type DownloadChoicesProps = {
  name: string;
  appStoreUrl: string;
  playStoreUrl: string;
  caseStudyUrl: string;
};

const buttonStyle = {
  display: "flex",
  minHeight: 64,
  alignItems: "center",
  justifyContent: "space-between",
  gap: 16,
  border: "1px solid var(--line)",
  borderRadius: 12,
  background: "var(--surface-raised)",
  color: "var(--ink)",
  padding: "14px 18px",
  textDecoration: "none",
};

export function DownloadChoices({
  name,
  appStoreUrl,
  playStoreUrl,
  caseStudyUrl,
}: DownloadChoicesProps) {
  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        padding: "clamp(24px, 6vw, 72px) 20px",
        background: "var(--void)",
        color: "var(--ink)",
      }}
    >
      <section
        className="download-choices"
        aria-labelledby="download-title"
        style={{
          width: "100%",
          maxWidth: 520,
          border: "1px solid var(--line)",
          borderRadius: 18,
          background: "var(--surface)",
          padding: "clamp(24px, 6vw, 40px)",
        }}
      >
        <p
          style={{
            margin: "0 0 14px",
            color: "var(--accent-cyan)",
            fontSize: 12,
            fontWeight: 650,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
          }}
        >
          CatchZone · Official app links
        </p>
        <h1
          id="download-title"
          style={{
            margin: 0,
            color: "var(--ink)",
            fontFamily: "var(--font-display), var(--font-body), sans-serif",
            fontSize: "clamp(30px, 7vw, 42px)",
            letterSpacing: "-0.035em",
            lineHeight: 1.1,
          }}
        >
          Get {name}
        </h1>
        <p
          style={{
            margin: "14px 0 26px",
            color: "var(--ink-muted)",
            fontSize: 16,
            lineHeight: 1.65,
          }}
        >
          Choose your device to continue to the official app store.
        </p>

        <nav aria-label={`${name} app stores`} style={{ display: "grid", gap: 12 }}>
          <a href={appStoreUrl} style={buttonStyle}>
            <span>
              <span style={{ display: "block", fontSize: 16, fontWeight: 650 }}>
                App Store
              </span>
              <span style={{ display: "block", marginTop: 3, color: "var(--ink-muted)", fontSize: 13 }}>
                iPhone and iPad
              </span>
            </span>
            <span aria-hidden="true" style={{ color: "var(--accent-cyan)", fontSize: 20 }}>
              ↗
            </span>
          </a>
          <a href={playStoreUrl} style={buttonStyle}>
            <span>
              <span style={{ display: "block", fontSize: 16, fontWeight: 650 }}>
                Google Play
              </span>
              <span style={{ display: "block", marginTop: 3, color: "var(--ink-muted)", fontSize: 13 }}>
                Android
              </span>
            </span>
            <span aria-hidden="true" style={{ color: "var(--accent-cyan)", fontSize: 20 }}>
              ↗
            </span>
          </a>
        </nav>

        <p
          style={{
            margin: "22px 0 0",
            borderTop: "1px solid var(--line)",
            paddingTop: 18,
            color: "var(--ink-muted)",
            fontSize: 14,
            lineHeight: 1.6,
          }}
        >
          On a computer? Open this same link on your phone, or choose a store above.{" "}
          <a
            href={caseStudyUrl}
            style={{
              color: "var(--accent-cyan)",
              textDecoration: "underline",
              textUnderlineOffset: "3px",
            }}
          >
            View app details
          </a>
          .
        </p>
      </section>
      <style>{`
        .download-choices a:focus-visible {
          outline: 2px solid var(--accent-cyan);
          outline-offset: 4px;
        }
        @media (hover: hover) {
          .download-choices nav a:hover {
            border-color: var(--accent-cyan);
          }
        }
      `}</style>
    </div>
  );
}

export default DownloadChoices;
