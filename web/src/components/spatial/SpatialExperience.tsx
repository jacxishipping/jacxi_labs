"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { destinations, getDestination } from "@/data/destinations";
import { DestinationInterface } from "@/components/spatial/DestinationInterface";
import { useJXIAStore } from "@/store/jxiaStore";
import "./spatial-home.css";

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
    return Boolean(canvas.getContext("webgl2"));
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
  const lastOpeningSlug = useRef<string | null>(null);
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
      window.requestAnimationFrame(() => {
        const opener = lastOpeningSlug.current && document.getElementById(`destination-link-${lastOpeningSlug.current}`);
        (opener || document.getElementById("home-title"))?.focus();
      });
    }
    previousDestinationOpen.current = destinationOpen;
  }, [destinationOpen]);

  const begin = useCallback((slug: string, syncPath = true) => {
    if (phase !== "idle" || destinationOpen) return;
    selectedRef.current = slug;
    lastOpeningSlug.current = slug;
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
    if ((quietMode || textFirst) && (phase === "forward" || phase === "reverse")) {
      onArrive(phase);
    }
  }, [onArrive, phase, quietMode, textFirst]);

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
      <header className="spatial-header" aria-hidden={destinationOpen ? true : undefined} inert={destinationOpen || undefined}>
        <a className="wordmark" href="/" aria-label="jacxiLabs home">
          <span className="wordmark-symbol" aria-hidden="true"><i /><i /><i /></span>
          <span>jacxi<span className="wordmark-light">Labs</span></span>
        </a>
        <div className="header-metadata"><span>AI SYSTEMS / ENGINEERED</span><span className="live-mark"><i /> BUILT FOR REAL WORK</span></div>
        <div className="header-controls" aria-label="Experience controls">
          <button className="header-mode" type="button" aria-pressed={quietMode} disabled={reducedMotion} onClick={() => setQuietMotion((value) => !value)} title={reducedMotion ? "Reduced motion is enabled in your device settings." : "Reduce camera and hint motion."}>
            {reducedMotion ? "Reduced motion" : quietMotion ? "Quiet motion: on" : "Quiet motion: off"}
          </button>
          <button className="header-mode" type="button" aria-pressed={textFirst} onClick={() => setTextFirst((value) => !value)}>
            {textFirst ? "Text view: on" : "Text view: off"}
          </button>
        </div>
      </header>

      <div className="home-layout">
      <section className={`home-copy ${destinationOpen ? "copy-hidden" : ""}`} aria-label="Spatial experience introduction" aria-hidden={destinationOpen ? true : undefined} inert={destinationOpen || undefined}>
        <div className="kicker"><span>JX / 01</span><span>AI SYSTEMS FOR REAL WORK</span></div>
        <h1 id="home-title" tabIndex={-1}>Intelligence,<br /><em>built for work.</em></h1>
        <p className="home-lede">From the first idea to the systems behind it, we shape AI around the work people actually do.</p>
        <p className="home-services">Agentic AI <span> / </span> Automation <span> / </span> AI infrastructure <span> / </span> Intelligent workflows <span> / </span> AI applications <span> / </span> Multimodal systems</p>
        <div className="hero-actions">
          <a className="hero-primary" href="/solutions">Explore solutions <ArrowUpRight size={15} aria-hidden="true" /></a>
          <a className="hero-secondary" href="/contact">Contact <ArrowUpRight size={14} aria-hidden="true" /></a>
          <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{jxiaState === "GREETING" ? jxiaGreeting : ""}</span>
        </div>
        <a className="pathfinder-prompt" href="/solutions#choose-your-path">Not sure where to start? Choose a path <ArrowUpRight size={14} aria-hidden="true" /></a>
      </section>

      <div className="home-stage" aria-hidden={destinationOpen ? true : undefined} inert={destinationOpen || undefined}>
        <div className="scene-fallback" aria-hidden="true">
          <div className="fallback-horizon" />
          {destinations.map((item, index) => <div key={item.slug} className={`fallback-portal portal-${index + 1}`} />)}
          <div className="fallback-spine" />
        </div>
        {webgl && !textFirst && <div className="spatial-canvas" aria-hidden="true"><SpatialWorld phase={phase} destinationSlug={selectedSlug} quietMotion={quietMode} onSelect={begin} onArrive={onArrive} /></div>}
        <div className="stage-topline" aria-hidden="true"><span>JX / SPATIAL INDEX</span><span>01 — 06</span></div>
        <div className="stage-caption">
          <div><span className="stage-caption-label">MEET YOUR GUIDE</span><p>Explore the building with JXIA.</p></div>
          <button className="hero-jxia-action" type="button" onClick={sayHello}>
            {jxiaState === "GREETING" ? "JXIA is waving" : "Say hello"}<ArrowUpRight size={14} aria-hidden="true" />
          </button>
        </div>
        {!destinationOpen && hintSlug && <div className={`jxia-hint ${quietMode ? "is-quiet" : ""}`} aria-hidden="true"><span>JXIA / FIELD NOTE</span><p>{hintedDestination?.hint}</p></div>}
      </div>
      </div>

      {!destinationOpen && (
        <nav className="destination-nav" aria-label="Explore destinations" aria-busy={phase !== "idle"}>
          <div className="nav-label"><span>EXPLORE JACXILABS</span><span>SIX DESTINATIONS <ArrowDownRight size={14} aria-hidden="true" /></span></div>
          <div className="destination-list">
            {destinations.map((item) => (
              <a
                key={item.slug}
                id={`destination-link-${item.slug}`}
                href={`/${item.slug}`}
                className={`destination-link ${selectedSlug === item.slug ? "is-selected" : ""}`}
                onClick={(event) => {
                  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  if (phase === "idle") begin(item.slug);
                }}
                onFocus={() => setHintSlug(item.slug)}
                onBlur={() => setHintSlug(null)}
                onMouseEnter={() => setHintSlug(item.slug)}
                onMouseLeave={() => setHintSlug(null)}
                aria-current={selectedSlug === item.slug ? "page" : undefined}
                aria-describedby={`jxia-note-${item.slug}`}
              >
                <span className="destination-index">{item.index}</span>
                <span className="destination-name">{item.label}</span>
                <ArrowUpRight className="destination-arrow" size={14} strokeWidth={1.35} aria-hidden="true" />
                <span className="sr-only" id={`jxia-note-${item.slug}`}>JXIA note: {item.hint}</span>
              </a>
            ))}
          </div>
        </nav>
      )}

      <div className="home-footnote" aria-hidden={destinationOpen ? true : undefined}><span>JACXILABS / AI SYSTEMS, ENGINEERED</span><span>MADE FOR WHAT&apos;S NEXT</span></div>

      {destinationOpen && activeDestination && (
        <DestinationInterface destination={activeDestination} onReturn={returnToAtrium} />
      )}

      {(phase === "forward" || phase === "reverse") && <div className="travel-indicator" aria-live="polite"><span className="travel-indicator-line" />{phase === "forward" ? "CROSSING THRESHOLD" : "RETURNING TO BUILDING"}</div>}
    </main>
  );
}
