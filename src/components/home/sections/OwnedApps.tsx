import Image from "next/image";
import Link from "next/link";
import { projects } from "@/data/projects";
import { ISLAMQUEST_SCREENS, ISLAMQUEST_SCREEN_SIZE } from "@/data/islamquestShowcase";
import { Arrow, SectionHead } from "../ui";

/**
 * 05 Owned apps. IslamQuest leads with its real screens in a tall device
 * gallery; the rest follow as compact rows with their own banner art and
 * their verified status. In-development work is labelled as such.
 */
const ORDER = ["lumi", "rawdah-cycle", "cscs", "villagefront"];

export function OwnedApps() {
  const iq = projects.find((p) => p.slug === "islamquest");
  const rest = ORDER.map((slug) => projects.find((p) => p.slug === slug)).filter((p): p is NonNullable<typeof p> => !!p);
  const screens = [ISLAMQUEST_SCREENS[0], ISLAMQUEST_SCREENS[1], ISLAMQUEST_SCREENS[6]].filter((s): s is NonNullable<typeof s> => !!s);

  return (
    <section className="cz-section cz-apps" aria-labelledby="apps-title">
      <div className="cz-shell">
        <SectionHead id="apps-title" title="Products we build and publish">
          <p>Our own apps, designed, engineered and released by CatchZone.</p>
        </SectionHead>

        {iq ? (
          <article className="cz-iq" aria-labelledby="iq-title">
            <div className="cz-iq__gallery">
              {screens.map((s, i) => (
                <figure key={s.src} className={`cz-device cz-device--${i}`}>
                  <Image src={s.src} alt={s.alt} width={ISLAMQUEST_SCREEN_SIZE.width} height={ISLAMQUEST_SCREEN_SIZE.height} sizes="(min-width: 1024px) 15vw, 34vw" className="cz-device__screen" />
                </figure>
              ))}
            </div>
            <div className="cz-iq__copy">
              <p className="cz-status">
                <span className="cz-status__dot" />
                {iq.statusLabel}
              </p>
              <h3 id="iq-title" className="cz-product__title">
                {iq.title}
              </h3>
              <p className="cz-product__text">{iq.shortDescription}</p>
              <div className="cz-iq__stores">
                {iq.appStoreUrl ? (
                  <a href={iq.appStoreUrl} target="_blank" rel="noopener noreferrer" aria-label="IslamQuest on the App Store (opens in a new tab)">
                    <Image src="/assets/images/store/app-store-badge.svg" alt="" width={120} height={40} />
                  </a>
                ) : null}
                {iq.playStoreUrl ? (
                  <a href={iq.playStoreUrl} target="_blank" rel="noopener noreferrer" aria-label="IslamQuest on Google Play (opens in a new tab)">
                    <Image src="/assets/images/store/google-play-badge.png" alt="" width={135} height={40} />
                  </a>
                ) : null}
              </div>
              <Link href="/work/islamquest" className="cz-link">
                Read the IslamQuest case study <Arrow />
              </Link>
            </div>
          </article>
        ) : null}

        <ul className="cz-apps__rows" role="list">
          {rest.map((p) => (
            <li key={p.slug}>
              <Link href={`/work/${p.slug}`} className="cz-approw">
                <span className="cz-approw__art" aria-hidden="true">
                  {p.heroAsset ? (
                    <Image src={p.heroAsset} alt="" width={1024} height={500} sizes="(min-width: 1024px) 220px, 40vw" />
                  ) : (
                    <span className="cz-approw__placeholder">{p.title}</span>
                  )}
                </span>
                <span className="cz-approw__text">
                  <span className="cz-approw__title">{p.title}</span>
                  <span className="cz-approw__desc">{p.shortDescription}</span>
                  <span className="cz-approw__meta">{p.statusLabel}</span>
                </span>
                <span className={`cz-tag ${p.status === "live" ? "cz-tag--ok" : "cz-tag--wait"}`}>{p.status === "live" ? "Live" : "In development"}</span>
                <Arrow className="cz-approw__arrow" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
