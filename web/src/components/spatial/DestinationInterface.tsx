import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Destination } from "@/data/destinations";
import { destinations } from "@/data/destinations";
import { ContactForm } from "@/components/spatial/ContactForm";
import { ProductShowcase } from "@/components/spatial/ProductShowcase";
import { ChoosePath } from "@/components/spatial/ChoosePath";
import "@/components/spatial/destination-interface.css";

type Props = { destination: Destination; onReturn?: () => void };

function sectionId(title: string) {
  return `service-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

export function DestinationInterface({ destination, onReturn }: Props) {
  const position = destinations.findIndex((item) => item.slug === destination.slug);
  const previous = position > 0 ? destinations[position - 1] : null;
  const next = position < destinations.length - 1 ? destinations[position + 1] : null;
  const toc = destination.slug === "products"
    ? [{ id: "ai-bridge", label: "AI Bridge" }, { id: "jx-vgpu", label: "JX-VGPU" }]
    : destination.slug === "contact"
      ? [{ id: "contact-intake", label: "Email and form" }]
      : destination.sections.map((section) => ({ id: sectionId(section.title), label: section.title }));
  return (
    <section className={`destination-screen ${onReturn ? "destination-overlay" : "destination-route"}`} aria-labelledby="destination-title">
      <header className="destination-header">
        <div className="destination-header-brand">
          <a className="wordmark wordmark-small" href="/" aria-label="jacxiLabs home"><span className="wordmark-symbol" aria-hidden="true"><i /><i /><i /></span><span>jacxi<span className="wordmark-light">Labs</span></span></a>
          <span className="destination-crumb" aria-hidden="true">/ {destination.label.toLowerCase()}</span>
        </div>
        {onReturn ? (
          <button className="return-link" type="button" onClick={onReturn}><ArrowLeft size={15} aria-hidden="true" /> <span>Back to building</span><span className="return-key">ESC</span></button>
        ) : (
          <Link className="return-link" href="/"><ArrowLeft size={15} aria-hidden="true" /> <span>Back to building</span></Link>
        )}
      </header>

      <nav className="destination-index-bar" aria-label="Main destinations">
        {destinations.map((item) => (
          <Link
            key={item.slug}
            href={`/${item.slug}`}
            className="destination-index-item"
            aria-current={destination.slug === item.slug ? "page" : undefined}
          >
            <span>{item.index}</span>{item.label}
          </Link>
        ))}
      </nav>

      <div className="destination-scroll">
        <div className="destination-topline"><span>{destination.eyebrow}</span><span>JACXILABS&nbsp; / &nbsp;FIELD NOTES</span></div>
        <div className="destination-grid">
          <div className="destination-heading-column">
            <p className="destination-count">{destination.index}<span> / 06</span></p>
            <h1 id="destination-title" tabIndex={-1}>{destination.title}</h1>
            <p className="destination-summary">{destination.summary}</p>
            {toc.length > 1 && (
              <nav className="destination-toc" aria-label="On this page">
                <p>On this page</p>
                <ol>
                  {toc.map((entry, index) => (
                    <li key={entry.id}><a href={`#${entry.id}`}><span>{String(index + 1).padStart(2, "0")}</span>{entry.label}</a></li>
                  ))}
                </ol>
              </nav>
            )}
          </div>
          <div className="destination-content-column">
            <p className="destination-intro">{destination.intro}</p>
            {destination.slug === "contact" ? <div id="contact-intake"><ContactForm /></div> : destination.slug === "products" ? (
              <ProductShowcase />
            ) : (
              <>
                {destination.slug === "solutions" && <ChoosePath />}
                <div className="destination-sections">
                  {destination.sections.map((section, index) => (
                    <article className="destination-section" key={section.title} id={sectionId(section.title)}>
                      <span className="section-number">{String(index + 1).padStart(2, "0")}</span>
                      <div><h2>{section.title}</h2><p>{section.body}</p>
                        {section.points && <ul>{section.points.map((point) => <li key={point}>{point}</li>)}</ul>}
                      </div>
                      <ArrowUpRight size={14} className="section-mark" aria-hidden="true" />
                    </article>
                  ))}
                  {destination.slug === "solutions" && <p className="content-note">SERVICE AREAS / APPROVED FOR THIS CONCEPT</p>}
                  {destination.slug === "research" && <p className="content-note">PUBLICATION STATUS / NO PAPERS OR RESULTS SUPPLIED</p>}
                </div>
              </>
            )}
          </div>
        </div>
        <nav className="destination-pagination" aria-label="Destination pages">
          {previous ? (
            <Link className="destination-page-link" href={`/${previous.slug}`}><span>Previous</span><strong><ArrowLeft size={14} aria-hidden="true" /> {previous.label}</strong></Link>
          ) : <span />}
          {next ? (
            <Link className="destination-page-link destination-page-link--next" href={`/${next.slug}`}><span>Next</span><strong>{next.label} <ArrowUpRight size={14} aria-hidden="true" /></strong></Link>
          ) : <span />}
        </nav>
        <footer className="destination-footer"><span>JACXILABS / {destination.label.toUpperCase()}</span><span>DESIGNED FOR WHAT WORKS&nbsp; ↗</span></footer>
      </div>
    </section>
  );
}
