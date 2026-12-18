import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { destinations } from "@/data/destinations";

export default function NotFound() {
  return (
    <main className="not-found">
      <header className="not-found__header">
        <Link className="wordmark" href="/" aria-label="jacxiLabs home">
          <span className="wordmark-symbol" aria-hidden="true"><i /><i /><i /></span>
          <span>jacxi<span className="wordmark-light">Labs</span></span>
        </Link>
        <span>404 / NOT IN THE BUILDING</span>
      </header>
      <section className="not-found__body" aria-labelledby="not-found-title">
        <p className="not-found__eyebrow">JACXILABS / FIELD NOTE 404</p>
        <h1 id="not-found-title">This threshold isn&rsquo;t in the building.</h1>
        <p className="not-found__copy">
          The page you are looking for does not exist or has moved. Return to the atrium, or take one of the six indexed routes.
        </p>
        <Link className="not-found__primary" href="/">
          <ArrowLeft size={15} aria-hidden="true" /> Return to the atrium
        </Link>
        <nav className="not-found__grid" aria-label="Six jacxiLabs destinations">
          {destinations.map((destination) => (
            <Link key={destination.slug} href={`/${destination.slug}`}>
              <span>{destination.index}</span>
              {destination.label}
              <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          ))}
        </nav>
      </section>
    </main>
  );
}
