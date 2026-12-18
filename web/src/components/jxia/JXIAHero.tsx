"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowDownRight, Sparkles } from "lucide-react";
import { useJXIAStore } from "@/store/jxiaStore";

/**
 * JXIAHero
 * Clean, restrained, anti-slop JacxiLabs hero section with generous whitespace.
 * The right visual column acts as the tracked Drei <View> anchor (~40–50% desktop width).
 */
export function JXIAHero({
  heroAnchorRef,
}: {
  heroAnchorRef: React.RefObject<HTMLDivElement | null>;
}) {
  const transition = useJXIAStore((s) => s.transition);
  const celebrate = useJXIAStore((s) => s.celebrate);
  const state = useJXIAStore((s) => s.state);
  const expression = useJXIAStore((s) => s.expression);
  const glbAvailable = useJXIAStore((s) => s.glbAvailable);
  const reducedMotion = useJXIAStore((s) => s.reducedMotion);

  return (
    <section
      id="hero"
      className="relative flex min-h-[88vh] w-full items-center border-b border-slate-200/70 bg-[#F8FAFC] jx-subtle-grid"
    >
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 px-6 py-20 lg:grid-cols-12 lg:py-24">
        {/* Editorial Left Copy */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3.5 py-1.5 text-xs font-medium tracking-wide text-slate-600 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#6366F1]" />
            JacxiLabs Official Mascot
          </div>

          <h1 className="text-4xl font-semibold tracking-tight text-[#0F172A] sm:text-5xl lg:text-6xl lg:leading-[1.06]">
            Meet JXIA.
            <br />
            <span className="text-[#6366F1]">Calm, intelligent</span>{" "}
            <span className="text-[#8B5CF6]">presence.</span>
          </h1>

          <p className="mt-6 max-w-lg text-base leading-relaxed text-slate-600 sm:text-lg">
            A minimalist white-ceramic 3D companion engineered for restrained
            glow, independent eye tracking, and a single shared WebGL context
            across every scroll section.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => transition("GREETING", { force: true })}
              className="inline-flex items-center gap-2 rounded-full bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              <Sparkles className="h-4 w-4 text-[#8B5CF6]" />
              Say hello
            </button>
            <button
              type="button"
              onClick={celebrate}
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-[#0F172A] transition hover:border-[#6366F1] hover:text-[#6366F1]"
            >
              Trigger celebration
            </button>
            <a
              href="#architecture"
              className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-slate-600 transition hover:text-[#0F172A]"
            >
              Architecture
              <ArrowDownRight className="h-4 w-4" />
            </a>
          </div>

          {/* Transparent Live Status Metadata */}
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-200/80 pt-5 text-xs text-slate-500">
            <span>
              State: <strong className="font-semibold text-[#0F172A]">{state}</strong>
            </span>
            <span>
              Expression:{" "}
              <strong className="font-semibold text-[#0F172A]">{expression}</strong>
            </span>
            <span>
              Renderer:{" "}
              <strong className="font-semibold text-[#0F172A]">
                {glbAvailable ? "GLB Rig (/models/jxia.glb)" : "Procedural Ceramic Fallback"}
              </strong>
            </span>
          </div>
        </motion.div>

        {/* Hero 3D Viewport Anchor (~40–50% desktop hero visual area) */}
        <div className="relative lg:col-span-6">
          <div
            ref={heroAnchorRef}
            onMouseEnter={() => transition("CURIOUS")}
            onMouseLeave={() => transition("IDLE")}
            onClick={() => transition("HAPPY", { force: true })}
            className="relative aspect-[4/4.2] w-full cursor-pointer overflow-hidden rounded-3xl border border-slate-200/80 bg-[#F8FAFC] shadow-[0_20px_50px_rgba(15,23,42,0.06)]"
            role="img"
            aria-label="Interactive 3D render of JXIA, the white ceramic JacxiLabs mascot with luminous violet eyes"
          >
            {/* Static Poster Fallback (visible if WebGL is unavailable or loading) */}
            <div className="pointer-events-none absolute inset-0 -z-10 flex flex-col items-center justify-center bg-gradient-to-b from-white to-slate-100 text-center">
              <div className="relative h-28 w-28 rounded-full border-2 border-[#6366F1]/40 bg-white shadow-inner">
                <div className="absolute inset-x-4 top-9 flex h-9 items-center justify-center gap-4 rounded-full bg-[#0F172A]">
                  <span className="h-3 w-2.5 rounded-full bg-[#8B5CF6]" />
                  <span className="h-3 w-2.5 rounded-full bg-[#8B5CF6]" />
                </div>
              </div>
              <p className="mt-4 text-xs font-medium text-slate-400">
                JXIA static poster fallback
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
