"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { destinations, getDestination } from "@/data/destinations";
import { DestinationInterface } from "@/components/spatial/DestinationInterface";
import { DestinationMenu, DisplayControls, type ThemeChoice } from "@/components/spatial/DisplayControls";
import { ReleaseLedger } from "@/components/spatial/ReleaseLedger";
import { useJXIAStore } from "@/store/jxiaStore";
import "./spatial-home.css";

type JourneyPhase = "idle" | "forward" | "reverse" | "arrived";
type SceneProps = {
  phase: JourneyPhase;
  destinationSlug: string | null;
  quietMotion: boolean;
  theme: ThemeChoice;
  storyProgress: MutableRefObject<number>;
  onSelect: (slug: string) => void;
  onArrive: (phase: JourneyPhase) => void;
  onReady: () => void;
  onFailure: () => void;
};
const SpatialWorld = dynamic<SceneProps>(
  () => import("@/components/spatial/SpatialWorld").then((module) => module.SpatialWorld),
  { ssr: false, loading: () => null }
);

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2"));
  } catch {
    return false;
  }
}

type SaveDataNavigator = Navigator & { connection?: { saveData?: boolean } };

function playChime() {
  const AudioContextClass = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    const context = new AudioContextClass();
    const now = context.currentTime;
    [660, 880].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = now + index * 0.09;
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.035, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.45);
    });
    window.setTimeout(() => void context.close(), 900);
  } catch {}
}

export function SpatialExperience() {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [sceneState, setSceneState] = useState<"loading" | "slow" | "ready" | "failed">("loading");
  const [sceneAttempt, setSceneAttempt] = useState(0);
  const [traveling, setTraveling] = useState(false);
  const [phase, setPhase] = useState<JourneyPhase>("idle");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [destinationOpen, setDestinationOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [quietMotion, setQuietMotion] = useState(false);
  const [textFirst, setTextFirst] = useState(false);
  const [theme, setTheme] = useState<ThemeChoice>("light");
  const [hintSlug, setHintSlug] = useState<string | null>(null);
  const [storyIndex, setStoryIndex] = useState(0);
  const [settledIndex, setSettledIndex] = useState(0);
  const [tipsEnabled, setTipsEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [tourPlaying, setTourPlaying] = useState(false);
  const [saveData, setSaveData] = useState(false);
  const [motionPreferencesReady, setMotionPreferencesReady] = useState(false);
  const storyProgress = useRef(0);
  const storyRef = useRef<HTMLElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const chapterRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<HTMLSpanElement>(null);
  const selectedRef = useRef<string | null>(null);
  const lastOpeningId = useRef<string | null>(null);
  const previousDestinationOpen = useRef(false);
  const quietMode = reducedMotion || quietMotion;
  const sceneAvailable = Boolean(webgl && !textFirst && !saveData && sceneState === "ready");
  const sceneReady = useCallback(() => setSceneState("ready"), []);
  const sceneFailed = useCallback(() => setSceneState("failed"), []);
  const jxiaState = useJXIAStore((state) => state.state);
  const jxiaGreeting = useJXIAStore((state) => state.greetingMessage);
  const sayHello = useCallback(() => {
    let returning = false;
    try {
      returning = window.localStorage.getItem("jx.visited") === "1";
      window.localStorage.setItem("jx.visited", "1");
    } catch {}
    const hour = new Date().getHours();
    const part = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
    useJXIAStore.getState().transition("GREETING", {
      force: true,
      message: returning
        ? `Good ${part}. I'm JXIA. Explore the six thresholds whenever you're ready.`
        : "Welcome to the observatory. I'm JXIA, your guide to the six thresholds.",
    });
    if (soundEnabled) playChime();
  }, [soundEnabled]);
  const meetJXIA = useCallback(() => {
    const store = useJXIAStore.getState();
    if (store.state === "IDLE" || store.state === "SLEEPING") {
      store.transition("CURIOUS", { force: true });
    }
  }, []);
  const leaveJXIA = useCallback(() => {
    const store = useJXIAStore.getState();
    if (store.state === "CURIOUS") store.transition("IDLE", { force: true });
  }, []);

  const changeTextFirst = useCallback((value: boolean) => {
    setTextFirst(value);
    if (!value) {
      setSceneState("loading");
      setSceneAttempt((attempt) => attempt + 1);
    }
    try { window.localStorage.setItem("jx.simpleView", value ? "1" : "0"); } catch {}
  }, []);
  const changeQuietMotion = useCallback((value: boolean) => {
    setQuietMotion(value);
    try { window.localStorage.setItem("jx.reduceMotion", value ? "1" : "0"); } catch {}
  }, []);
  const changeTheme = useCallback((value: ThemeChoice) => {
    setTheme(value);
    document.documentElement.dataset.theme = value;
    try { window.localStorage.setItem("jx.theme", value); } catch {}
  }, []);
  const changeTips = useCallback((value: boolean) => {
    setTipsEnabled(value);
    try { window.localStorage.setItem("jx.tips", value ? "1" : "0"); } catch {}
  }, []);
  const changeSound = useCallback((value: boolean) => {
    setSoundEnabled(value);
    try { window.localStorage.setItem("jx.sound", value ? "1" : "0"); } catch {}
  }, []);

  useEffect(() => {
    try {
      if (window.localStorage.getItem("jx.simpleView") === "1") setTextFirst(true);
      if (window.localStorage.getItem("jx.reduceMotion") === "1") setQuietMotion(true);
      if (window.localStorage.getItem("jx.theme") === "dark") {
        setTheme("dark");
        document.documentElement.dataset.theme = "dark";
      }
      if (window.localStorage.getItem("jx.tips") === "0") setTipsEnabled(false);
      if (window.localStorage.getItem("jx.sound") === "1") setSoundEnabled(true);
    } catch {}
    setMotionPreferencesReady(true);
  }, []);

  useEffect(() => {
    setWebgl(hasWebGL());
    const connection = (navigator as SaveDataNavigator).connection;
    setSaveData(Boolean(connection?.saveData));
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(motion.matches);
    updateMotion();
    motion.addEventListener?.("change", updateMotion);
    return () => motion.removeEventListener?.("change", updateMotion);
  }, []);

  useEffect(() => {
    if (!webgl || textFirst || saveData || sceneState !== "loading") return;
    const timer = window.setTimeout(() => setSceneState((state) => state === "loading" ? "slow" : state), 6000);
    return () => window.clearTimeout(timer);
  }, [webgl, textFirst, saveData, sceneState, sceneAttempt]);

  // Rest after a minute of inactivity; any pointer or key activity wakes the mascot.
  useEffect(() => {
    let lastActivity = Date.now();
    const touch = () => {
      lastActivity = Date.now();
      const store = useJXIAStore.getState();
      if (store.state === "SLEEPING") store.transition("IDLE", { force: true });
    };
    const timer = window.setInterval(() => {
      if (Date.now() - lastActivity < 60000) return;
      const store = useJXIAStore.getState();
      if (store.state === "IDLE") store.transition("SLEEPING", { force: true });
    }, 5000);
    window.addEventListener("pointermove", touch, { passive: true });
    window.addEventListener("keydown", touch);
    window.addEventListener("click", touch);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pointermove", touch);
      window.removeEventListener("keydown", touch);
      window.removeEventListener("click", touch);
    };
  }, []);

  useEffect(() => {
    useJXIAStore.getState().setReducedMotion(quietMode);
  }, [quietMode]);

  useEffect(() => {
    if (!destinationOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [destinationOpen]);

  useEffect(() => {
    if (destinationOpen) {
      window.requestAnimationFrame(() => document.getElementById("destination-title")?.focus());
    } else if (previousDestinationOpen.current) {
      window.requestAnimationFrame(() => {
        const opener = lastOpeningId.current && document.getElementById(lastOpeningId.current);
        (opener || document.getElementById("home-title"))?.focus();
      });
    }
    previousDestinationOpen.current = destinationOpen;
  }, [destinationOpen]);

  // One native-scroll read, one write pass: the camera, route ink and chapter label share progress.
  useEffect(() => {
    const stage = storyRef.current;
    if (!stage) return;
    document.documentElement.classList.add("jx-scroll-ready");
    let frame = 0;
    let lastIndex = -1;
    const update = () => {
      frame = 0;
      const rect = stage.getBoundingClientRect();
      const travel = Math.max(1, stage.offsetHeight - window.innerHeight);
      const progress = textFirst ? 0 : clamp01(-rect.top / travel);
      storyProgress.current = progress;

      const entry = clamp01((progress - 0.035) / 0.14);
      // Complete the card reveal before the first room's selected stop.
      const chapter = clamp01((progress - 0.105) / 0.07);
      setTraveling(progress > 0.12 && !textFirst);
      const intro = introRef.current;
      const chapterPanel = chapterRef.current;
      if (intro) {
        intro.style.opacity = String(1 - entry);
        intro.style.transform = `translate3d(0, ${-entry * 18}px, 0)`;
        intro.inert = entry > 0.92 && !textFirst;
      }
      if (chapterPanel) {
        chapterPanel.style.opacity = textFirst ? "0" : String(chapter);
        chapterPanel.style.transform = `translate3d(0, ${(1 - chapter) * 16}px, 0)`;
        chapterPanel.inert = chapter < 0.12 || textFirst;
      }
      if (pathRef.current) {
        pathRef.current.style.transform = `scaleX(${clamp01((progress - 0.12) / 0.77)})`;
      }

      const routeProgress = clamp01((progress - 0.12) / 0.77);
      const nextIndex = Math.min(destinations.length - 1, Math.floor(routeProgress * destinations.length));
      if (nextIndex !== lastIndex) {
        lastIndex = nextIndex;
        setStoryIndex(nextIndex);
      }
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.documentElement.classList.remove("jx-scroll-ready");
    };
  }, [textFirst, storyProgress]);

  const goToChapter = useCallback((index: number) => {
    const stage = storyRef.current;
    if (!stage) return;
    const travel = Math.max(1, stage.offsetHeight - window.innerHeight);
    const progress = 0.12 + ((index + 0.5) / destinations.length) * 0.77;
    window.scrollTo({ top: stage.offsetTop + progress * travel, behavior: quietMode ? "auto" : "smooth" });
  }, [quietMode]);

  useEffect(() => {
    const timer = window.setTimeout(() => setSettledIndex(storyIndex), 700);
    return () => window.clearTimeout(timer);
  }, [storyIndex]);

  // The guide points toward the threshold currently in view, without fighting user-triggered states.
  useEffect(() => {
    if (!tipsEnabled || destinationOpen || textFirst || reducedMotion) return;
    if (storyProgress.current < 0.15 || storyProgress.current > 0.95) return;
    const store = useJXIAStore.getState();
    if (store.state !== "IDLE") return;
    store.transition("POINTING", {
      pointDirection: settledIndex < 3 ? "left" : "right",
      message: destinations[settledIndex].hint,
    });
  }, [settledIndex, destinationOpen, textFirst, reducedMotion, tipsEnabled]);

  useEffect(() => {
    if (!tourPlaying) return;
    if (quietMode || textFirst || destinationOpen) { setTourPlaying(false); return; }
    const timer = window.setInterval(() => {
      goToChapter((storyIndex + 1) % destinations.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [tourPlaying, storyIndex, goToChapter, quietMode, textFirst, destinationOpen]);

  // The release ledger gets its own explaining pose when it comes into view.
  useEffect(() => {
    if (destinationOpen) return;
    const section = document.querySelector('[data-section="release-ledger"]');
    if (!section || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const store = useJXIAStore.getState();
        if (entry.isIntersecting) {
          store.transition("EXPLAINING", { message: "These records keep release and readiness separate." });
        } else if (store.state === "EXPLAINING") {
          store.transition("IDLE", { force: true });
        }
      });
    }, { threshold: 0.35 });
    observer.observe(section);
    return () => observer.disconnect();
  }, [destinationOpen]);

  const begin = useCallback((slug: string, syncPath = true, openerId?: string) => {
    if (phase !== "idle" || destinationOpen) return;
    selectedRef.current = slug;
    lastOpeningId.current = openerId ?? `destination-link-${slug}`;
    setSelectedSlug(slug);
    setDestinationOpen(false);
    const goImmediately = !sceneAvailable || reducedMotion || quietMotion || textFirst;
    setPhase(goImmediately ? "arrived" : "forward");
    useJXIAStore.getState().transition(goImmediately ? "IDLE" : "THINKING", {
      force: true,
      message: goImmediately ? undefined : `Opening ${getDestination(slug)?.label ?? slug}.`,
    });
    if (goImmediately) {
      window.setTimeout(() => {
        setDestinationOpen(true);
        if (syncPath) window.history.pushState({ spatialIndex: true }, "", `/${slug}`);
      }, 0);
    }
  }, [destinationOpen, phase, quietMotion, reducedMotion, textFirst, sceneAvailable]);

  const returnToAtrium = useCallback(() => {
    if (!destinationOpen && phase !== "forward") return;
    setDestinationOpen(false);
    if (window.location.pathname !== "/") window.history.back();
    const returnImmediately = !sceneAvailable || reducedMotion || quietMotion || textFirst;
    setPhase(returnImmediately ? "idle" : "reverse");
    if (returnImmediately) {
      setSelectedSlug(null);
      selectedRef.current = null;
    }
  }, [destinationOpen, phase, quietMotion, reducedMotion, textFirst, sceneAvailable]);

  const onArrive = useCallback((finishedPhase: JourneyPhase) => {
    if (finishedPhase === "forward") {
      setPhase("arrived");
      setDestinationOpen(true);
      useJXIAStore.getState().transition("IDLE", { force: true });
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
      useJXIAStore.getState().transition("IDLE", { force: true });
      if (window.location.pathname !== "/") window.history.replaceState({ spatialIndex: true }, "", "/");
    }
  }, []);

  useEffect(() => {
    if ((quietMode || textFirst || !sceneAvailable) && (phase === "forward" || phase === "reverse")) {
      onArrive(phase);
    }
  }, [onArrive, phase, quietMode, textFirst, sceneAvailable]);

  useEffect(() => {
    function onPopState() {
      const slug = window.location.pathname.split("/").filter(Boolean)[0];
      if (!slug) {
        if (selectedRef.current) {
          setDestinationOpen(false);
          setPhase(sceneAvailable && !quietMode && !textFirst ? "reverse" : "idle");
          if (!sceneAvailable || quietMode || textFirst) {
            selectedRef.current = null;
            setSelectedSlug(null);
          }
        }
      } else if (getDestination(slug) && slug !== selectedRef.current) {
        selectedRef.current = slug;
        setSelectedSlug(slug);
        setDestinationOpen(false);
        setPhase(sceneAvailable && !quietMode && !textFirst ? "forward" : "idle");
        if (!sceneAvailable || quietMode || textFirst) setDestinationOpen(true);
      }
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [quietMode, textFirst, sceneAvailable]);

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
  const currentChapter = destinations[storyIndex];
  const showSceneStatus = !textFirst && (webgl === false || saveData || sceneState === "failed" || sceneState === "slow" || (traveling && sceneState === "loading"));
  const statusLabel = webgl === false || sceneState === "failed" ? "3D unavailable · static view" : saveData ? "Data saver · static view" : sceneState === "slow" ? "3D is taking longer · static view" : "Preparing 3D · static view";

  return (
    <main className={`spatial-home ${motionPreferencesReady ? "motion-ready" : ""} ${destinationOpen ? "is-destination" : ""} ${quietMode ? "quiet-motion" : ""} ${textFirst ? "text-first" : ""}`}>
      <a className="skip-link" href="#jx-atlas-title">Skip the journey</a>
      <header className="spatial-header jx-header" aria-hidden={destinationOpen ? true : undefined} inert={destinationOpen || undefined}>
        <a className="wordmark" href="/" aria-label="jacxiLabs home">
          <span className="wordmark-symbol" aria-hidden="true"><i /><i /><i /></span>
          <span>jacxi<span className="wordmark-light">Labs</span></span>
        </a>
        <div className="header-metadata jx-header__metadata"><span>AI SYSTEMS / ENGINEERED</span><span className="live-mark"><i /> BUILT FOR REAL WORK</span></div>
        <div className="header-controls jx-header__controls">
          <DestinationMenu />
          <DisplayControls
            textFirst={textFirst}
            quietMotion={quietMotion}
            reducedMotion={reducedMotion}
            theme={theme}
            tipsEnabled={tipsEnabled}
            soundEnabled={soundEnabled}
            onTextFirst={changeTextFirst}
            onQuietMotion={changeQuietMotion}
            onTheme={changeTheme}
            onTips={changeTips}
            onSound={changeSound}
          />
        </div>
      </header>

      <section id="top" ref={storyRef} className="jx-observatory" aria-labelledby="home-title" data-section="observatory" aria-hidden={destinationOpen || undefined} inert={destinationOpen || undefined}>
        <div className={`jx-observatory__pin ${traveling ? "is-traveling" : ""}`} data-component="observatory-stage">
          <div className="jx-observatory__floorprint" aria-hidden="true"><span /><span /><span /></div>
          <div className={`scene-fallback active-room-${storyIndex + 1}`} aria-hidden="true">
            <div className="fallback-horizon" />
            {destinations.map((item, index) => <div key={item.slug} className={`fallback-portal portal-${index + 1}`}><span>{item.index}</span></div>)}
            <div className="fallback-spine" />
            <div className={`jx-scene-art art-${currentChapter.slug}`}><i /><i /><i /></div>
          </div>
          {webgl && !textFirst && !saveData && sceneState !== "failed" && (
            <div className="spatial-canvas jx-observatory__canvas" aria-hidden="true" style={{ visibility: sceneAvailable ? "visible" : "hidden" }}>
              <SceneBoundary key={sceneAttempt} onFailure={sceneFailed}>
                <SpatialWorld phase={phase} destinationSlug={selectedSlug} quietMotion={quietMode} theme={theme} storyProgress={storyProgress} onSelect={begin} onArrive={onArrive} onReady={sceneReady} onFailure={sceneFailed} />
              </SceneBoundary>
            </div>
          )}

          {showSceneStatus && (
            <div className="jx-scene-status" role="status">
              <span className="status-label">{statusLabel}</span>
              <strong>{currentChapter.index} / {currentChapter.label}</strong>
              <p>{currentChapter.summary}</p>
              <button type="button" onClick={() => changeTextFirst(true)}>Use text view</button>
            </div>
          )}

          <div className="jx-observatory__topline" aria-hidden="true"><span>JX / PORCELAIN OBSERVATORY</span><span>ATRIUM · SIX THRESHOLDS</span></div>

          <div className="jx-observatory__intro" ref={introRef}>
            <div className="jx-observatory__eyebrow"><span>JX / 01</span><span>AI SYSTEMS FOR REAL WORK</span></div>
            <h1 id="home-title" tabIndex={-1}>Intelligence,<br />built for<br /><em>work.</em></h1>
            <p className="jx-observatory__lede">From the first idea to the systems behind it, we shape AI around the work people actually do.</p>
            <p className="jx-observatory__services">Agentic AI <i>/</i> Automation <i>/</i> AI infrastructure <i>/</i> Intelligent workflows <i>/</i> AI applications <i>/</i> Multimodal systems</p>
            <div className="jx-observatory__actions">
              <a className="jx-observatory__primary" href="/solutions">Explore solutions <ArrowUpRight size={16} aria-hidden="true" /></a>
              <a className="jx-observatory__secondary" href="/contact">Contact <ArrowUpRight size={15} aria-hidden="true" /></a>
            </div>
            <p className="jx-observatory__scroll-hint"><span aria-hidden="true"><ArrowDown size={14} /></span> Scroll to travel through six thresholds</p>
            <div className="jx-observatory__text-atlas" aria-label="Six destination links">
              {destinations.map((item) => (
                <a key={item.slug} id={`text-destination-link-${item.slug}`} href={`/${item.slug}`} onClick={(event) => { event.preventDefault(); begin(item.slug, true, `text-destination-link-${item.slug}`); }}>
                  <span>{item.index}</span>{item.label}<ArrowUpRight size={13} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <div className="jx-observatory__chapter" data-state="tour" ref={chapterRef} inert>
            <p className="jx-observatory__eyebrow"><span>{currentChapter.index} / 06</span><span>DESTINATION IN VIEW</span></p>
            <h2>{currentChapter.label}</h2>
            <p className="jx-observatory__chapter-summary">{currentChapter.summary}</p>
            <div className="jx-observatory__chapter-actions">
              <button type="button" id={`chapter-open-${currentChapter.slug}`} className="jx-observatory__open" disabled={phase !== "idle"} onClick={() => begin(currentChapter.slug, true, `chapter-open-${currentChapter.slug}`)}>
                Open {currentChapter.label}<ArrowUpRight size={15} aria-hidden="true" />
              </button>
              {currentChapter.slug === "products" && <>
                <a className="jx-observatory__source" href="https://github.com/jacxishipping/bridgeai3/releases/tag/v0.3.1" target="_blank" rel="noopener noreferrer">AI Bridge release ↗</a>
                <a className="jx-observatory__source" href="https://github.com/jacxishipping/JXGPU/releases/tag/v0.2.0-rc.8" target="_blank" rel="noopener noreferrer">JX-VGPU release ↗</a>
              </>}
            </div>
            <nav className="jx-observatory__chapter-nav" aria-label="Move between rooms">
              <button type="button" disabled={storyIndex === 0} onClick={() => goToChapter(storyIndex - 1)}>← Previous</button>
              <button type="button" disabled={storyIndex === destinations.length - 1} onClick={() => goToChapter(storyIndex + 1)}>Next →</button>
            </nav>
          </div>

          <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{`Destination in view: ${destinations[settledIndex].label}`}</span>

          <nav className="jx-observatory__index" aria-label="Threshold index">
            <div className="jx-observatory__index-head">
              <button type="button" className="jx-observatory__tour" aria-pressed={tourPlaying} disabled={quietMode} onClick={() => setTourPlaying((value) => !value)} title={quietMode ? "Reduced motion is enabled." : "Advance through the six thresholds automatically."}>
                {tourPlaying ? "Pause tour" : "Play tour"}
              </button>
            </div>
            <div className="jx-observatory__index-track" aria-hidden="true"><span ref={pathRef} /></div>
            <div className="jx-observatory__index-steps">
              {destinations.map((item, index) => (
                <button
                  key={item.slug}
                  type="button"
                  className={index === storyIndex ? "is-active" : ""}
                  aria-current={index === storyIndex ? "step" : undefined}
                  aria-label={`Go to ${item.label}`}
                  onClick={() => goToChapter(index)}
                >
                  <span className="jx-observatory__stop-number">{item.index}</span><span className="jx-observatory__stop-label">{item.label}</span><i aria-hidden="true" />
                </button>
              ))}
            </div>
          </nav>

          {(jxiaState === "GREETING" || jxiaState === "POINTING") && tipsEnabled && (
            <div className={`jx-observatory__greeting ${storyIndex > 0 ? "is-traveling" : ""}`} role="status" aria-live="polite" aria-atomic="true">
              <span>JXIA</span>
              <p>{jxiaGreeting}</p>
            </div>
          )}

          <div className="jx-observatory__guide" aria-hidden={destinationOpen ? true : undefined} inert={destinationOpen || undefined}>
            <div><span>MEET YOUR GUIDE</span><p>Explore the building with JXIA.</p></div>
            <button type="button" onMouseEnter={meetJXIA} onMouseLeave={leaveJXIA} onFocus={meetJXIA} onBlur={leaveJXIA} onClick={sayHello}>
              {jxiaState === "GREETING" ? "JXIA is waving" : "Say hello"}<ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </div>
          {!destinationOpen && hintSlug && (
            <div className={`jx-observatory__field-note ${quietMode ? "is-quiet" : ""}`} aria-hidden="true">
              <span>JXIA / FIELD NOTE</span><p>{hintedDestination?.hint}</p>
            </div>
          )}
        </div>
      </section>

      <div className="jx-afterstory" aria-hidden={destinationOpen ? true : undefined} inert={destinationOpen || undefined}>
          <section className="jx-atlas" aria-labelledby="jx-atlas-title" data-section="destination-atlas">
            <div className="jx-atlas__head">
              <div><p className="jx-atlas__eyebrow">A WORKING INDEX / 01—06</p><h2 id="jx-atlas-title">Choose a threshold.</h2></div>
              <p>Six ways into the work. Each room opens directly, with the same accessible text-first route.</p>
            </div>
            <nav className="jx-atlas__grid" aria-label="Six jacxiLabs destinations">
              {destinations.map((item) => (
                <a
                  key={item.slug}
                  id={`destination-link-${item.slug}`}
                  href={`/${item.slug}`}
                  className={`jx-atlas__link ${selectedSlug === item.slug ? "is-selected" : ""}`}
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
                  <span className="jx-atlas__number">{item.index}</span>
                  <span className="jx-atlas__copy"><strong>{item.label}</strong><span>{item.summary}</span></span>
                  <ArrowUpRight className="jx-atlas__arrow" size={17} aria-hidden="true" />
                  <span className="sr-only" id={`jxia-note-${item.slug}`}>JXIA note: {item.hint}</span>
                </a>
              ))}
            </nav>
          </section>

          <ReleaseLedger />

          <footer className="jx-contact-band" data-section="contact-band">
            <div className="jx-contact-band__inner">
              <div><p className="jx-contact-band__eyebrow">NEXT / A DIRECT CONVERSATION</p><h2>Bring us the hard part.</h2><p>Start with the work, its constraints, and what a better outcome would look like.</p></div>
              <div className="jx-contact-band__action">
                <a href="mailto:jacxishipping@gmail.com">Email jacxishipping@gmail.com <ArrowUpRight size={17} aria-hidden="true" /></a>
                <span>The contact form composes a draft in your mail app; nothing is stored by this site.</span>
              </div>
            </div>
            <div className="jx-contact-band__foot"><span>JACXILABS / AI SYSTEMS, ENGINEERED</span><a href="#top">Return to the atrium ↑</a></div>
          </footer>
      </div>

      {destinationOpen && activeDestination && <DestinationInterface destination={activeDestination} onReturn={returnToAtrium} />}
      {(phase === "forward" || phase === "reverse") && <div className="threshold-vignette" aria-hidden="true" />}
      {(phase === "forward" || phase === "reverse") && <div className="travel-indicator" aria-live="polite"><span className="travel-indicator-line" />{phase === "forward" ? "CROSSING THRESHOLD" : "RETURNING TO BUILDING"}</div>}
    </main>
  );
}
