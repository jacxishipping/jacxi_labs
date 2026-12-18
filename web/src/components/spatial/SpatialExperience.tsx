"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { destinations, getDestination } from "@/data/destinations";
import { DestinationInterface } from "@/components/spatial/DestinationInterface";
import { useJXIAStore } from "@/store/jxiaStore";

type JourneyPhase = "idle" | "forward" | "reverse" | "arrived";
type SceneProps = {
  phase: JourneyPhase;
  destinationSlug: string | null;
  onSelect: (slug: string) => void;
  onArrive: (phase: JourneyPhase) => void;
};
const SpatialWorld = dynamic<SceneProps>(
  () => import("@/components/spatial/SpatialWorld").then((module) => module.SpatialWorld),
  { ssr: false, loading: () => null }
);

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function SpatialExperience() {
  const [webgl, setWebgl] = useState(false);
  const [phase, setPhase] = useState<JourneyPhase>("idle");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [destinationOpen, setDestinationOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const selectedRef = useRef<string | null>(null);

  useEffect(() => {
    setWebgl(hasWebGL());
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => {
      setReducedMotion(motion.matches);
      useJXIAStore.getState().setReducedMotion(motion.matches);
    };
    updateMotion();
    motion.addEventListener?.("change", updateMotion);
    return () => motion.removeEventListener?.("change", updateMotion);
  }, []);

  const begin = useCallback((slug: string, syncPath = true) => {
    if (phase !== "idle" || destinationOpen) return;
    selectedRef.current = slug;
    setSelectedSlug(slug);
    setDestinationOpen(false);
    setPhase(!webgl || reducedMotion ? "arrived" : "forward");
    if (!webgl || reducedMotion) {
      window.setTimeout(() => {
        setDestinationOpen(true);
        if (syncPath) window.history.pushState({ spatialIndex: true }, "", `/${slug}`);
      }, reducedMotion ? 0 : 180);
    }
  }, [destinationOpen, phase, reducedMotion, webgl]);

  const returnToAtrium = useCallback(() => {
    if (!destinationOpen && phase !== "forward") return;
    setDestinationOpen(false);
    if (window.location.pathname !== "/") window.history.back();
    setPhase(webgl && !reducedMotion ? "reverse" : "idle");
    if (!webgl || reducedMotion) {
      setSelectedSlug(null);
      selectedRef.current = null;
      window.setTimeout(() => setPhase("idle"), 0);
    }
  }, [destinationOpen, phase, reducedMotion, webgl]);

  const onArrive = useCallback((finishedPhase: JourneyPhase) => {
    if (finishedPhase === "forward") {
      setPhase("arrived");
      setDestinationOpen(true);
      const slug = selectedRef.current;
      if (slug && window.location.pathname !== `/${slug}`) {
        window.history.pushState({ spatialIndex: true }, "", `/${slug}`);
      }
      return;
    }
    if (finishedPhase === "reverse") {
      setSelectedSlug(null);
      selectedRef.current = null;
      setPhase("idle");
      setDestinationOpen(false);
      if (window.location.pathname !== "/") window.history.replaceState({ spatialIndex: true }, "", "/");
    }
  }, []);

  useEffect(() => {
    function onPopState() {
      const slug = window.location.pathname.split("/").filter(Boolean)[0];
      if (!slug) {
        if (selectedRef.current) {
          setDestinationOpen(false);
          setPhase(webgl && !reducedMotion ? "reverse" : "idle");
          if (!webgl || reducedMotion) {
            selectedRef.current = null;
            setSelectedSlug(null);
          }
        }
      } else if (getDestination(slug) && slug !== selectedRef.current) {
        selectedRef.current = slug;
        setSelectedSlug(slug);
        setDestinationOpen(false);
        setPhase(webgl && !reducedMotion ? "forward" : "idle");
        if (!webgl || reducedMotion) setDestinationOpen(true);
      }
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [reducedMotion, webgl]);

  const activeDestination = selectedSlug ? getDestination(selectedSlug) : undefined;

  return (
    <main className={`spatial-home ${destinationOpen ? "is-destination" : ""}`}>
      <div className="scene-fallback" aria-hidden="true">
        <div className="fallback-horizon" />
        {destinations.map((item, index) => <div key={item.slug} className={`fallback-portal portal-${index + 1}`} />)}
        <div className="fallback-spine" />
      </div>
      {webgl && <div className="spatial-canvas" aria-hidden="true"><SpatialWorld phase={phase} destinationSlug={selectedSlug} onSelect={begin} onArrive={onArrive} /></div>}

      <header className="spatial-header">
        <a className="wordmark" href="/" aria-label="jacxiLabs home">
          <span className="wordmark-symbol" aria-hidden="true"><i /><i /><i /></span>
          <span>jacxi<span className="wordmark-light">Labs</span></span>
        </a>
        <div className="header-metadata"><span>AI SYSTEMS / ENGINEERED</span><span className="live-mark"><i /> SPATIAL CONCEPT 01</span></div>
      </header>

      <section className={`home-copy ${destinationOpen ? "copy-hidden" : ""}`} aria-label="Spatial experience introduction">
        <div className="kicker"><span>01—06</span><span>THE SPATIAL INDEX</span></div>
        <h1>Intelligence,<br /><em>given form.</em></h1>
        <p className="home-lede">AI systems shaped around real work.<br />Enter a space to explore the thinking.</p>
        <div className="journey-note"><span className="journey-line" /><span>SELECT A THRESHOLD TO ENTER</span><ArrowDownRight size={15} strokeWidth={1.4} /></div>
      </section>

      <div className="scene-annotations" aria-hidden={destinationOpen ? true : undefined}>
        <span className="annotation annotation-top">JX—01&nbsp;&nbsp; / &nbsp;&nbsp;SPATIAL INDEX</span>
        <span className="annotation annotation-side">AN ARCHITECTURE FOR INTELLIGENCE</span>
        <span className="annotation annotation-coordinate">ENGINEERED / HUMAN / CONTEXT<br />SYSTEMS / WORK / POSSIBILITY</span>
      </div>

      {!destinationOpen && (
        <nav className="destination-nav" aria-label="Explore destinations">
          <div className="nav-label"><span>DESTINATIONS</span><span>SELECT TO ENTER</span></div>
          <div className="destination-list">
            {destinations.map((item) => (
              <button key={item.slug} type="button" className="destination-link" onClick={() => begin(item.slug)} disabled={phase !== "idle"}>
                <span className="destination-index">{item.index}</span>
                <span className="destination-name">{item.label}</span>
                <ArrowUpRight className="destination-arrow" size={14} strokeWidth={1.35} />
              </button>
            ))}
          </div>
        </nav>
      )}

      <div className="home-footnote"><span>JACXILABS / NEW COMPANY, OPEN FIELD</span><span>DESIGN STUDY&nbsp; · &nbsp;2026</span></div>

      {destinationOpen && activeDestination && (
        <DestinationInterface destination={activeDestination} onReturn={returnToAtrium} />
      )}

      {phase !== "idle" && <div className="travel-indicator" aria-live="polite"><span className="travel-indicator-line" />{phase === "forward" ? "CROSSING THRESHOLD" : "RETURNING TO INDEX"}</div>}
    </main>
  );
}
