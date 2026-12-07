import { ConnectCore } from "@/components/connect/ConnectCore";

/**
 * A lightweight "signal flow" diagram for AI and automation pages: where
 * requests come from → the rules and approved information they pass through →
 * what happens next. Real HTML text (readable, translatable, searchable) with
 * CSS connector lines; the moving light on each line stops under reduced
 * motion. Phones stack it vertically.
 */
export function FlowDiagram({
  inputs,
  outputs,
  core,
  coreNote,
  label,
  className,
}: {
  inputs: string[];
  outputs: string[];
  core: string;
  coreNote?: string;
  /** Accessible summary of the whole diagram. */
  label: string;
  className?: string;
}) {
  return (
    <figure className={`relative ${className ?? ""}`} aria-label={label}>
      <div className="flex flex-col items-center gap-0 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-center md:gap-0">
        {/* inputs */}
        <ul className="flex flex-wrap justify-center gap-2 md:flex-col md:items-end md:gap-3" aria-label="Where requests come from">
          {inputs.map((item, i) => (
            <li key={item} className="flex items-center">
              <span className="rounded-full border border-line bg-surface/80 px-3.5 py-1.5 text-xs font-medium text-ink-muted backdrop-blur-sm sm:text-sm">
                {item}
              </span>
              <span
                aria-hidden="true"
                className="cz-flow-line ml-0 hidden h-px w-10 md:block lg:w-14"
                style={{ ["--cz-flow-delay" as string]: `${i * 0.45}s` }}
              />
            </li>
          ))}
        </ul>

        <span aria-hidden="true" className="cz-flow-line my-3 block h-8 w-px md:hidden" data-axis="y" />

        {/* core */}
        <div className="flex w-[11rem] flex-col items-center text-center md:w-[12.5rem]">
          <ConnectCore className="h-28 w-28 md:h-32 md:w-32" />
          <figcaption className="mt-3">
            <span className="block font-display text-sm font-bold text-ink">{core}</span>
            {coreNote && <span className="mt-1 block text-xs leading-snug text-ink-faint">{coreNote}</span>}
          </figcaption>
        </div>

        <span aria-hidden="true" className="cz-flow-line my-3 block h-8 w-px md:hidden" data-axis="y" />

        {/* outputs */}
        <ul className="flex flex-wrap justify-center gap-2 md:flex-col md:items-start md:gap-3" aria-label="What happens next">
          {outputs.map((item, i) => (
            <li key={item} className="flex items-center">
              <span
                aria-hidden="true"
                className="cz-flow-line hidden h-px w-10 md:block lg:w-14"
                data-dir="out"
                style={{ ["--cz-flow-delay" as string]: `${1.2 + i * 0.45}s` }}
              />
              <span className="rounded-full border border-accent-cyan/25 bg-accent-cyan/[0.06] px-3.5 py-1.5 text-xs font-medium text-ink sm:text-sm">
                {item}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}
