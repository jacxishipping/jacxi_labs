import { ArrowUpRight, ExternalLink } from "lucide-react";
import { CopyValue } from "@/components/CopyValue";
import { releaseLedgerContent } from "@/components/spatial/release-ledger-content";
import "./release-ledger.css";

export function ReleaseLedger() {
  const content = releaseLedgerContent;
  return (
    <section className="jrl" aria-labelledby="jrl-title" data-section="release-ledger" data-screen="release-ledger" data-theme="light">
      <div className="jrl__inner">
        <div className="jrl__heading">
          <p className="jrl__eyebrow"><span>{content.eyebrow}</span><span>{content.marker}</span></p>
          <div className="jrl__heading-row">
            <h2 id="jrl-title">{content.title}</h2>
            <p>{content.description}</p>
          </div>
        </div>

        <div className="jrl__records">
          {content.records.map((record) => (
            <article className="jrl__record" key={record.id} aria-labelledby={`${record.id}-title`}>
              <div className="jrl__record-main">
                <div className="jrl__record-meta"><span>{record.index} / PRODUCT</span><span className={`jrl__badge jrl__badge--${record.tone}`}>{record.releaseLabel}</span></div>
                <div className="jrl__title-row"><h3 id={`${record.id}-title`}>{record.name}</h3><span className="jrl__version">{record.version}<CopyValue value={record.version} label={`${record.name} version`} compact /></span></div>
                <p className="jrl__purpose">{record.purpose}</p>

                <dl className="jrl__gates" aria-label={record.id === "ai-bridge-record" ? "AI Bridge readiness by deployment scope" : "JX-VGPU release boundaries"}>
                  {record.rows.map((row) => (
                    <div className={`jrl__gate ${"note" in row ? "jrl__gate--note" : ""}`} key={row.label}>
                      <dt>{row.label}</dt>
                      <dd className={`jrl__state jrl__state--${row.tone}`}>{row.value}</dd>
                      {"note" in row && <small>{row.note}</small>}
                    </div>
                  ))}
                </dl>
                {"boundary" in record && <p className="jrl__boundary">{record.boundary}</p>}

                <div className="jrl__links">
                  <a href={record.release} target="_blank" rel="noopener noreferrer">Official release <ExternalLink size={14} aria-hidden="true" /></a>
                  <CopyValue value={record.release} label={`${record.name} release link`} compact />
                  <a href={record.evidence} target="_blank" rel="noopener noreferrer">{record.evidenceLabel} <ExternalLink size={14} aria-hidden="true" /></a>
                  <a href="/products">Product details and downloads <ArrowUpRight size={15} aria-hidden="true" /></a>
                </div>
              </div>

              <figure className="jrl__figure">
                <img src={record.image} srcSet={record.imageSrcSet} sizes="(max-width: 760px) 100vw, 520px" width={record.imageWidth} height={record.imageHeight} alt={record.imageAlt} loading="lazy" decoding="async" />
                <figcaption><span>{record.index} / DIAGRAM</span>{record.caption}</figcaption>
              </figure>
            </article>
          ))}
        </div>
        <p className="jrl__source-note">{content.sourceNote}</p>
      </div>
    </section>
  );
}
