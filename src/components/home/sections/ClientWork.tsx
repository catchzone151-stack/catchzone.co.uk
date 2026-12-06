import Image from "next/image";
import Link from "next/link";
import { clientWork } from "@/data/clientWork";
import { Arrow, External, SectionHead } from "../ui";

/**
 * 04 Client work. Blossom first, FDE second (mandatory order), shown in
 * dimensional browser frames with the real captures. Summaries are the
 * verified one-liners; no outcomes are claimed.
 */
export function ClientWork() {
  const items = [...clientWork].sort((a, b) => a.order - b.order);
  return (
    <section className="cz-section cz-clients" aria-labelledby="clients-title">
      <div className="cz-shell">
        <SectionHead id="clients-title" title="Built for real businesses">
          <p>Websites we have designed and built for client businesses, shown as they are live today.</p>
          <Link href="/work" className="cz-link">
            All work <Arrow />
          </Link>
        </SectionHead>

        <div className="cz-clients__list">
          {items.map((item, i) => {
            const domain = item.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
            return (
              <article key={item.slug} className={`cz-client ${i % 2 ? "cz-client--flip" : ""}`} aria-labelledby={`client-${item.slug}`}>
                <div className="cz-client__frames">
                  <div className="cz-browser cz-browser--back" aria-hidden="true">
                    <div className="cz-browser__bar">
                      <i />
                      <i />
                      <i />
                    </div>
                    <Image src={item.secondaryImage} alt="" width={1672} height={941} sizes="(min-width: 1024px) 34vw, 70vw" className="cz-browser__img" />
                  </div>
                  <div className="cz-browser cz-browser--front">
                    <div className="cz-browser__bar">
                      <i />
                      <i />
                      <i />
                      <span className="cz-browser__url">{domain}</span>
                    </div>
                    <Image
                      src={item.primaryImage}
                      alt={`${item.name} homepage, designed and built by CatchZone`}
                      width={1672}
                      height={941}
                      sizes="(min-width: 1024px) 52vw, 92vw"
                      className="cz-browser__img"
                    />
                  </div>
                </div>
                <div className="cz-client__copy">
                  <h3 id={`client-${item.slug}`} className="cz-h3">
                    {item.name}
                  </h3>
                  <p>{item.summary}</p>
                  {item.secondaryStatus ? (
                    <p className="cz-client__status">
                      <span className="cz-tag cz-tag--wait">{item.secondaryStatus.label}</span>
                      {item.secondaryStatus.description}
                    </p>
                  ) : null}
                  <a href={item.url} className="cz-link" target="_blank" rel="noopener noreferrer">
                    Visit {domain} <External />
                    <span className="visually-hidden"> (opens in a new tab)</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
