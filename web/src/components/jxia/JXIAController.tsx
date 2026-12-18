"use client";

import React, { Component, Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, View } from "@react-three/drei";
import { JXIACharacter } from "./JXIACharacter";
import { useJXIAStore } from "@/store/jxiaStore";

interface ErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<
  { children: React.ReactNode; onFallback?: () => void },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onFallback?.();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function StudioLighting({ compact = false }: { compact?: boolean }) {
  return (
    <>
      <ambientLight intensity={compact ? 0.85 : 0.72} color="#F8FAFC" />
      <directionalLight
        position={[3, 4.5, 4]}
        intensity={1.55}
        color="#FFFFFF"
        castShadow={!compact}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-3.2, 2.5, 2.2]} intensity={0.65} color="#EEF2FF" />
      <directionalLight position={[0.5, 3.0, -3.5]} intensity={0.85} color="#8B5CF6" />
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.8}
          position={[0, 4, 2]}
          rotation={[Math.PI / 2.2, 0, 0]}
          scale={[6, 4, 1]}
          color="#FFFFFF"
        />
        <Lightformer
          form="circle"
          intensity={1.4}
          position={[3, 1, -2]}
          scale={3}
          color="#C4B5FD"
        />
      </Environment>
      {!compact && (
        <ContactShadows
          position={[0, -0.96, 0]}
          opacity={0.22}
          scale={3.6}
          blur={2.4}
          far={2.6}
          color="#0F172A"
        />
      )}
    </>
  );
}

/**
 * JXIAController
 * Single shared WebGL <Canvas> rendering both the Hero and Floating Companion
 * via Drei <View> scissored DOM anchors — zero duplicate WebGL contexts.
 */
export function JXIAController({
  heroAnchorRef,
  companionAnchorRef,
}: {
  heroAnchorRef: React.RefObject<HTMLDivElement | null>;
  companionAnchorRef: React.RefObject<HTMLDivElement | null>;
}) {
  const [webglFailed, setWebglFailed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const transition = useJXIAStore((s) => s.transition);
  const setPointer = useJXIAStore((s) => s.setPointer);
  const setReducedMotion = useJXIAStore((s) => s.setReducedMotion);
  const setScrolledPastHero = useJXIAStore((s) => s.setScrolledPastHero);
  const scrolledPastHero = useJXIAStore((s) => s.scrolledPastHero);
  const companionDismissed = useJXIAStore((s) => s.companionDismissed);

  useEffect(() => {
    setMounted(true);

    // Responsive check & reduced-motion media listener
    const checkViewport = () => setIsMobile(window.innerWidth < 768);
    checkViewport();
    window.addEventListener("resize", checkViewport);

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(motionQuery.matches);
    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    motionQuery.addEventListener("change", onMotionChange);

    // Initial friendly greeting wave (respects reduced motion)
    if (!motionQuery.matches) {
      const waveTimer = setTimeout(() => {
        useJXIAStore.getState().transition("GREETING", { force: true });
      }, 450);
      return () => {
        clearTimeout(waveTimer);
        window.removeEventListener("resize", checkViewport);
        motionQuery.removeEventListener("change", onMotionChange);
      };
    }

    return () => {
      window.removeEventListener("resize", checkViewport);
      motionQuery.removeEventListener("change", onMotionChange);
    };
  }, [setReducedMotion]);

  // Global pointer tracking for independent eye & head tracking
  useEffect(() => {
    let lastMove = Date.now();
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      setPointer(nx, ny);
      lastMove = Date.now();

      if (useJXIAStore.getState().state === "SLEEPING") {
        useJXIAStore.getState().transition("IDLE", { force: true });
      }
    };

    const idleInterval = setInterval(() => {
      const current = useJXIAStore.getState();
      if (Date.now() - lastMove > 60000 && current.state === "IDLE" && !current.reducedMotion) {
        current.transition("SLEEPING");
      }
    }, 5000);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      clearInterval(idleInterval);
    };
  }, [setPointer]);

  // Scroll listener to reveal floating companion after passing hero
  useEffect(() => {
    const onScroll = () => {
      const heroEl = heroAnchorRef.current;
      if (!heroEl) return;
      const rect = heroEl.getBoundingClientRect();
      setScrolledPastHero(rect.bottom < 180);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [heroAnchorRef, setScrolledPastHero]);

  if (!mounted || webglFailed) return null;

  return (
    <WebGLErrorBoundary onFallback={() => setWebglFailed(true)}>
      <div
        className="pointer-events-none fixed inset-0 z-20"
        aria-hidden="true"
      >
        <Canvas
          className="h-full w-full"
          shadows={!isMobile}
          dpr={isMobile ? [1, 1.5] : [1, 2]}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          }}
          eventSource={typeof document !== "undefined" ? document.body : undefined}
          eventPrefix="client"
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              setWebglFailed(true);
            });
          }}
        >
          {/* Hero 3D View */}
          <View track={heroAnchorRef as React.MutableRefObject<HTMLElement>}>
            <color attach="background" args={["#F8FAFC"]} />
            <perspectiveCamera position={[0, 0.25, 3.8]} fov={36} />
            <StudioLighting />
            <Suspense fallback={null}>
              <JXIACharacter
                onPointerOver={() => transition("CURIOUS")}
                onPointerOut={() => transition("IDLE")}
                onClick={() => transition("HAPPY", { force: true })}
              />
            </Suspense>
          </View>

          {/* Persistent Floating Companion 3D View (~80px desktop) */}
          {scrolledPastHero && !companionDismissed && (
            <View track={companionAnchorRef as React.MutableRefObject<HTMLElement>}>
              <perspectiveCamera position={[0, 0.35, 3.1]} fov={36} />
              <StudioLighting compact />
              <Suspense fallback={null}>
                <JXIACharacter compact />
              </Suspense>
            </View>
          )}
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
