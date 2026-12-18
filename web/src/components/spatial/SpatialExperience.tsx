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
  quietMotion: boolean;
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
  const [quietMotion, setQuietMotion] = useState(false);
  const [textFirst, setTextFirst] = useState(false);
  const [hintSlug, setHintSlug] = useState<string | null>(null);
  const selectedRef = useRef<string | null>(null);
  const previousDestinationOpen = useRef(false);
  const quietMode = reducedMotion || quietMotion;
  const jxiaState = useJXIAStore((state) => state.state);
  const jxiaGreeting = useJXIAStore((state) => state.greetingMessage);
  const sayHello = useCallback(() => useJXIAStore.getState().transition("GREETING", { force: true }), []);

  useEffect(() => {
    setWebgl(hasWebGL());
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(motion.matches);
    updateMotion();
    motion.addEventListener?.("change", updateMotion);
    return () => motion.removeEventListener?.("change", updateMotion);
  }, []);

  useEffect(() => {
    useJXIAStore.getState().setReducedMotion(quietMode);
  }, [quietMode]);

  useEffect(() => {
    if (destinationOpen) {
      window.requestAnimationFrame(() => document.getElementById("destination-title")?.focus());
    } else if (previousDestinationOpen.current) {
      window.requestAnimationFrame(() => document.getElementById("home-title")?.focus());
    }
    previousDestinationOpen.current = destinationOpen;
  }, [destinationOpen]);

  const begin = useCallback((slug: string, syncPath = true) => {
    if (phase !== "idle" || destinationOpen) return;
    selectedRef.current = slug;
    setSelectedSlug(slug);
    setDestinationOpen(false);
    const goImmediately = !webgl || reducedMotion || quietMotion || textFirst;
    setPhase(goImmediately ? "arrived" : "forward");
    if (goImmediately) {
      window.setTimeout(() => {
        setDestinationOpen(true);
        if (syncPath) window.history.pushState({ spatialIndex: true }, "", `/${slug}`);
      }, 0);
    }
  }, [destinationOpen, phase, quietMotion, reducedMotion, textFirst, webgl]);

  const returnToAtrium = useCallback(() => {
    if (!destinationOpen && phase !== "forward") return;
    setDestinationOpen(false);
    if (window.location.pathname !== "/") window.history.back();
    const returnImmediately = !webgl || reducedMotion || quietMotion || textFirst;
    setPhase(returnImmediately ? "idle" : "reverse");
    if (returnImmediately) {
      setSelectedSlug(null);
      selectedRef.current = null;
    }
  }, [destinationOpen, phase, quietMotion, reducedMotion, textFirst, webgl]);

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
          setPhase(webgl && !quietMode && !textFirst ? "reverse" : "idle");
          if (!webgl || quietMode || textFirst) {
            selectedRef.current = null;
            setSelectedSlug(null);
          }
        }
      } else if (getDestination(slug) && slug !== selectedRef.current) {
        selectedRef.current = slug;
        setSelectedSlug(slug);
        setDestinationOpen(false);
        setPhase(webgl && !quietMode && !textFirst ? "forward" : "idle");
        if (!webgl || quietMode || textFirst) setDestinationOpen(true);
      }
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [quietMode, textFirst, webgl]);

  useEffect(() => {
    if (!destinationOpen && phase !== "forward") return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      const target = event.target;
      if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable='true']")) return;
      event.preventDefault();
      returnToAtrium();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [destinationOpen, phase, returnToAtrium]);

  const activeDestination = selectedSlug ? getDestination(selectedSlug) : undefined;
  const hintedDestination = hintSlug ? getDestination(hintSlug) : undefined;

  return (
    <main className={`spatial-home ${destinationOpen ? "is-destination" : ""} ${quietMode ? "quiet-motion" : ""} ${textFirst ? "text-first" : ""}`}>
      <div className="scene-fallback" aria-hidden="true">
        <div className="fallback-horizon" />
        {destinations.map((item, index) => <div key={item.slug} className={`fallback-portal portal-${index + 1}`} />)}
        <div className="fallback-spine" />
      </div>
      {webgl && !textFirst && <div className="spatial-canvas" aria-hidden="true"><SpatialWorld phase={phase} destinationSlug={selectedSlug} quietMotion={quietMode} onSelect={begin} onArrive={onArrive} /></div>}

      <header className="spatial-header" aria-hidden={destinationOpen ? true : undefined} inert={destinationOpen || undefined}>
        <a className="wordmark" href="/" aria-label="jacxiLabs home">
          <span className="wordmark-symbol" aria-hidden="true"><i /><i /><i /></span>
          <span>jacxi<span className="wordmark-light">Labs</span></span>
        </a>
        <div className="header-metadata"><span>AI SYSTEMS / ENGINEERED</span><span className="live-mark"><i /> SPATIAL CONCEPT 01</span></div>
        <div className="header-controls" aria-label="Experience controls">
          <button className="header-mode" type="button" aria-pressed={quietMode} disabled={reducedMotion} onClick={() => setQuietMotion((value) => !value)} title={reducedMotion ? "Reduced motion is enabled in your device settings." : "Reduce camera and hint motion."}>
            {reducedMotion ? "Reduced motion" : quietMotion ? "Quiet motion on" : "Quiet motion off"}
          </button>
          <button className="header-mode" type="button" aria-pressed={textFirst} onClick={() => setTextFirst((value) => !value)}>
            {textFirst ? "Text-first" : "3D view"}
          </button>
        </div>
      </header>

      <section className={`home-copy ${destinationOpen ? "copy-hidden" : ""}`} aria-label="Spatial experience introduction" aria-hidden={destinationOpen ? true : undefined} inert={destinationOpen || undefined}>
        <div className="kicker"><span>01—06</span><span>THE SPATIAL INDEX</span></div>
        <h1 id="home-title" tabIndex={-1}>Intelligence,<br /><em>built for work.</em></h1>
        <p className="home-lede">Agentic AI, automation, custom AI infrastructure, intelligent workflows, AI-powered applications, and multimodal systems.</p>
        <div className="hero-actions">
          <a className="hero-primary" href="/solutions">Explore solutions <ArrowUpRight size={15} aria-hidden="true" /></a>
          <a className="hero-secondary" href="/contact">Contact <ArrowUpRight size={14} aria-hidden="true" /></a>
          <button className="hero-jxia-action" type="button" onClick={sayHello}>
            {jxiaState === "GREETING" ? "JXIA is waving" : "Say hello to JXIA"}
            <ArrowUpRight size={13} aria-hidden="true" />
          </button>
          <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{jxiaState === "GREETING" ? jxiaGreeting : ""}</span>
        </div>
        <a className="pathfinder-prompt" href="/solutions#choose-your-path">Not sure where to start? Choose a path <ArrowUpRight size={12} aria-hidden="true" /></a>
        <div className="journey-note"><span className="journey-line" /><span>USE THE DESTINATION INDEX BELOW</span><ArrowDownRight size={15} strokeWidth={1.4} /></div>
      </section>

      <div className="scene-annotations" aria-hidden={destinationOpen ? true : undefined}>
        <span className="annotation annotation-top">JX—01&nbsp;&nbsp; / &nbsp;&nbsp;SPATIAL INDEX</span>
        <span className="annotation annotation-side">AN ARCHITECTURE FOR INTELLIGENCE</span>
        <span className="annotation annotation-coordinate">ENGINEERED / HUMAN / CONTEXT<br />SYSTEMS / WORK / POSSIBILITY</span>
      </div>

      {!destinationOpen && (
        <nav className="destination-nav" aria-label="Explore destinations" aria-busy={phase !== "idle"}>
          <div className="nav-label"><span>DESTINATION INDEX</span><span>KEYBOARD / TOUCH / POINTER</span></div>
          <div className="destination-list">
            {destinations.map((item) => (
              <button
                key={item.slug}
                type="button"
                className={`destination-link ${selectedSlug === item.slug ? "is-selected" : ""}`}
                onClick={() => begin(item.slug)}
                onFocus={() => setHintSlug(item.slug)}
                onBlur={() => setHintSlug(null)}
                onMouseEnter={() => setHintSlug(item.slug)}
                aria-pressed={selectedSlug === item.slug}
                aria-label={`Open ${item.label} destination`}
                aria-describedby={`jxia-note-${item.slug}`}
                disabled={phase !== "idle"}
              >
                <span className="destination-index">{item.index}</span>
                <span className="destination-name">{item.label}</span>
                <ArrowUpRight className="destination-arrow" size={14} strokeWidth={1.35} aria-hidden="true" />
                <span className="sr-only" id={`jxia-note-${item.slug}`}>JXIA note: {item.hint}</span>
              </button>
            ))}
          </div>
        </nav>
      )}

      {!destinationOpen && (
        <aside className={`jxia-hint ${quietMode ? "is-quiet" : ""}`} aria-hidden="true">
          <span>JXIA / FIELD NOTE</span>
          <p>{hintedDestination?.hint ?? "Tap JXIA to say hello, or focus a destination for a short note."}</p>
        </aside>
      )}

      <div className="home-footnote"><span>JACXILABS / NEW COMPANY, OPEN FIELD</span><span>DESIGN STUDY&nbsp; · &nbsp;2026</span></div>

      {destinationOpen && activeDestination && (
        <DestinationInterface destination={activeDestination} onReturn={returnToAtrium} />
      )}

      {(phase === "forward" || phase === "reverse") && <div className="travel-indicator" aria-live="polite"><span className="travel-indicator-line" />{phase === "forward" ? "CROSSING THRESHOLD" : "RETURNING TO BUILDING"}</div>}
    </main>
  );
}
