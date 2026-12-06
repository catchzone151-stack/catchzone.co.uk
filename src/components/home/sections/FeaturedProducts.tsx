import Image from "next/image";
import Link from "next/link";
import { LANGUAGE_COUNT } from "@/data/voice/languages";
import { Arrow, SectionHead } from "../ui";

/**
 * 03 Featured products. School HR first, Voice second, each a generous
 * editorial panel with its original logo, one sample visual and its own CTA.
 * Sample data only; nothing here connects to either product.
 */

function HrVisual() {
  return (
    <div className="cz-prodvis cz-prodvis--hr" aria-hidden="true">
      <div className="cz-hrcard cz-hrcard--back">
        <p className="cz-hrcard__k">Annual leave</p>
        <p className="cz-hrcard__v">3 days, with line manager</p>
        <span className="cz-tag cz-tag--wait">Awaiting</span>
      </div>
      <div className="cz-hrcard cz-hrcard--main">
        <div className="cz-hrcard__head">
          <span className="cz-hrcard__avatar">S</span>
          <div>
            <p className="cz-hrcard__name">Additional hours claim</p>
            <p className="cz-hrcard__meta">Year 4 teacher, Example Primary School</p>
          </div>
        </div>
        <dl className="cz-hrcard__rows">
          <div>
            <dt>Parents&rsquo; evening</dt>
            <dd>2.5 hrs</dd>
          </div>
          <div>
            <dt>Line manager</dt>
            <dd>
              <span className="cz-tag cz-tag--ok">Approved</span>
            </dd>
          </div>
          <div>
            <dt>Headteacher</dt>
            <dd>
              <span className="cz-tag cz-tag--ok">Approved</span>
            </dd>
          </div>
        </dl>
      </div>
      <div className="cz-hrcard cz-hrcard--front">
        <p className="cz-hrcard__k">TOIL available</p>
        <p className="cz-hrcard__big">6.0 hrs</p>
      </div>
      <p className="cz-prodvis__label">Sample data</p>
    </div>
  );
}

function VoiceVisual() {
  const bars = [18, 34, 52, 28, 64, 40, 72, 46, 30, 58, 36, 22, 44, 60, 26, 14];
  return (
    <div className="cz-prodvis cz-prodvis--voice" aria-hidden="true">
      <div className="cz-bubble cz-bubble--a">
        <span className="cz-bubble__lang">English</span>
        <p>Could I book an appointment for Thursday morning?</p>
      </div>
      <div className="cz-wave">
        {bars.map((h, i) => (
          <span key={i} style={{ height: `${h}%`, ["--i" as string]: i }} />
        ))}
      </div>
      <div className="cz-bubble cz-bubble--b">
        <span className="cz-bubble__lang">Español</span>
        <p>¿Podría reservar una cita para el jueves por la mañana?</p>
      </div>
      <p className="cz-prodvis__label">Illustrative conversation</p>
    </div>
  );
}

export function FeaturedProducts() {
  return (
    <section className="cz-section cz-products" aria-labelledby="products-title">
      <div className="cz-shell">
        <SectionHead id="products-title" title="Software for real-world challenges">
          <p>Alongside client work, we build and sell our own products. Each one started with a problem we saw organisations struggle with every day.</p>
        </SectionHead>

        <article className="cz-product cz-product--hr" aria-labelledby="hr-title">
          <div className="cz-product__copy">
            <Image src="/brand/school-hr/catchzone-school-hr-logo-dark.svg" alt="CatchZone School HR" width={200} height={90} className="cz-product__logo theme-only-dark" />
            <Image src="/brand/school-hr/catchzone-school-hr-logo-light.svg" alt="CatchZone School HR" width={200} height={90} className="cz-product__logo theme-only-light" />
            <h3 id="hr-title" className="cz-product__title">
              Less administration. More time for your school.
            </h3>
            <p className="cz-product__text">
              Additional-hours claims, leave, TOIL and return-to-work forms in one place, with line-manager and headteacher approvals instead of paper and email chains.
            </p>
            <p className="cz-product__price">
              Packages from <strong>£1,950</strong> per school / year
            </p>
            <Link href="/school-hr" className="cz-btn cz-btn--primary">
              Explore School HR <Arrow />
            </Link>
          </div>
          <HrVisual />
        </article>

        <article className="cz-product cz-product--voice" aria-labelledby="voice-title">
          <div className="cz-product__copy">
            <Image src="/brand/voice/catchzone-voice-logo-dark.svg" alt="CatchZone Voice" width={262} height={48} className="cz-product__logo theme-only-dark" />
            <Image src="/brand/voice/catchzone-voice-logo-light.svg" alt="CatchZone Voice" width={262} height={48} className="cz-product__logo theme-only-light" />
            <h3 id="voice-title" className="cz-product__title">
              Different languages. One conversation.
            </h3>
            <p className="cz-product__text">
              Spoken translation with live captions, so your team can support customers without relying on a shared language. {LANGUAGE_COUNT} languages supported.
            </p>
            <Link href="/voice" className="cz-btn cz-btn--ghost">
              Explore CatchZone Voice <Arrow />
            </Link>
          </div>
          <VoiceVisual />
        </article>
      </div>
    </section>
  );
}
