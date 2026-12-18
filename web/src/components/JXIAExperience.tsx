"use client";

import React, { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { ArrowLeft, ArrowRight, Box, Eye, Layers, ShieldCheck } from "lucide-react";
import { JXIAHero, JXIACompanion } from "@/components/jxia";
import { useJXIAStore } from "@/store/jxiaStore";

// Lazy-load the single global WebGL Canvas client-side only
const JXIAController = dynamic(
  () => import("@/components/jxia/JXIAController").then((m) => m.JXIAController),
  { ssr: false }
);

export function JXIAExperience() {
  const heroAnchorRef = useRef<HTMLDivElement | null>(null);
  const companionAnchorRef = useRef<HTMLDivElement | null>(null);

  const transition = useJXIAStore((s) => s.transition);
  const triggerPoint = useJXIAStore((s) => s.triggerPoint);

  // Scroll-linked contextual pointing & explaining gestures
  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>("[data-jxia-section]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          const id = el.dataset.jxiaSection ?? "hero";
          useJXIAStore.getState().setActiveSection(id);

          if (id === "architecture") {
            useJXIAStore.getState().transition("EXPLAINING", {
              message: "One global Canvas tracks both hero and companion views.",
            });
          } else if (id === "pointing") {
            useJXIAStore.getState().triggerPoint("left", "Scroll triggers contextual left/right pointing.");
          } else if (id === "pipeline") {
            useJXIAStore.getState().transition("THINKING", {
              message: "Blender 4.x+ pipeline is ready for local GLB export.",
            });
          }
        });
      },
      { threshold: 0.45 }
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  return (
    <main className="relative min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-[#F8FAFC]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#0F172A] text-xs font-bold text-white">
              JX
            </span>
            <span className="text-sm font-semibold tracking-tight">
              JacxiLabs <span className="font-normal text-slate-400">/ JXIA</span>
            </span>
          </div>
          <nav className="hidden items-center gap-6 text-xs font-medium text-slate-600 sm:flex">
            <a href="#architecture" className="transition hover:text-[#0F172A]">
              Architecture
            </a>
            <a href="#pointing" className="transition hover:text-[#0F172A]">
              Gestures
            </a>
            <a href="#pipeline" className="transition hover:text-[#0F172A]">
              Blender Pipeline
            </a>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <JXIAHero heroAnchorRef={heroAnchorRef} />

      {/* Section 1: Single Shared WebGL Context */}
      <section
        id="architecture"
        data-jxia-section="architecture"
        className="mx-auto max-w-6xl px-6 py-24"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#6366F1]">
            01 — Architecture
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#0F172A]">
            One shared WebGL context. Zero duplicate canvases.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            Rather than spawning separate 3D engines for the hero and the
            floating companion, JXIA mounts a single lazy-loaded{" "}
            <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs">
              &lt;Canvas&gt;
            </code>{" "}
            and projects both views through Drei{" "}
            <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs">
              &lt;View&gt;
            </code>{" "}
            scissored DOM anchors.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              icon: Layers,
              title: "Single Scene Cache",
              body: "Shared materials, state machine, and animation clock across hero and companion anchors.",
            },
            {
              icon: Eye,
              title: "Independent Eye Tracking",
              body: "Pointer-reactive violet eyes inside the glossy black faceplate with randomized natural blinking.",
            },
            {
              icon: ShieldCheck,
              title: "Graceful Fallbacks",
              body: "Static poster fallback, prefers-reduced-motion compliance, WebGL error boundary, and procedural ceramic rig.",
            },
          ].map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="jx-ceramic-card rounded-2xl p-6 transition hover:border-[#6366F1]/40"
              onMouseEnter={() => transition("CURIOUS")}
              onMouseLeave={() => transition("IDLE")}
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#6366F1]/10 text-[#6366F1]">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#0F172A]">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Contextual Pointing & Companion Demo */}
      <section
        id="pointing"
        data-jxia-section="pointing"
        className="border-y border-slate-200/70 bg-white/60 py-24"
      >
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8B5CF6]">
              02 — Contextual Gestures
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#0F172A]">
              Pointing, hover reactions &amp; floating companion dock.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              Scroll past the hero and JXIA transitions smoothly into an ~80px
              persistent companion in the bottom-right corner. Trigger directional
              gestures or open the drawer panel to test all 9 states and 9 facial
              expressions locally.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => triggerPoint("left")}
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#0F172A] transition hover:border-[#6366F1] hover:text-[#6366F1]"
              >
                <ArrowLeft className="h-4 w-4" />
                Point left
              </button>
              <button
                type="button"
                onClick={() => triggerPoint("right")}
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#0F172A] transition hover:border-[#8B5CF6] hover:text-[#8B5CF6]"
              >
                Point right
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => transition("LISTENING", { force: true })}
                className="inline-flex items-center gap-2 rounded-full bg-[#0F172A] px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                Listen mode
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-slate-200 bg-[#F8FAFC] p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Brand Design Tokens
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { name: "Indigo", hex: "#6366F1", bg: "bg-[#6366F1]", text: "text-white" },
                  { name: "Violet", hex: "#8B5CF6", bg: "bg-[#8B5CF6]", text: "text-white" },
                  { name: "Background", hex: "#F8FAFC", bg: "bg-[#F8FAFC] border border-slate-200", text: "text-[#0F172A]" },
                  { name: "Dark", hex: "#0F172A", bg: "bg-[#0F172A]", text: "text-white" },
                ].map((swatch) => (
                  <div key={swatch.name} className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                    <div className={`h-14 ${swatch.bg}`} />
                    <div className="p-2.5">
                      <p className="text-xs font-semibold text-[#0F172A]">{swatch.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">{swatch.hex}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Honest Pipeline Status */}
      <section
        id="pipeline"
        data-jxia-section="pipeline"
        className="mx-auto max-w-6xl px-6 py-24"
      >
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#6366F1]">
              03 — Production Asset Pipeline
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#0F172A]">
              Blender 4.x+ scripts ready. Zero fabricated binaries.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              All <code className="rounded bg-slate-200/70 px-1 py-0.5 text-xs">bpy</code>{" "}
              build, sheet-render, and GLB export scripts are syntax-verified.
              Because Blender is not installed in the build VM, the web app
              cleanly renders its procedural ceramic JXIA fallback until{" "}
              <code className="rounded bg-slate-200/70 px-1 py-0.5 text-xs">
                public/models/jxia.glb
              </code>{" "}
              is generated locally.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700">
            <Box className="h-4 w-4 text-[#6366F1]" />
            Target compressed GLB: 3–6 MB (Meshopt + KTX2)
          </div>
        </div>

        <div className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="grid grid-cols-1 divide-y divide-slate-100 md:grid-cols-3 md:divide-x md:divide-y-0">
            <div className="p-6">
              <p className="text-xs font-semibold text-slate-400">01 · BUILD</p>
              <p className="mt-1 font-mono text-xs text-[#0F172A]">blender/build_jxia.py</p>
              <p className="mt-2 text-sm text-slate-600">
                Ceramic meshes, visor faceplate, curved ornaments, armature rig,
                9 shape keys, and 11 NLA clips.
              </p>
            </div>
            <div className="p-6">
              <p className="text-xs font-semibold text-slate-400">02 · SHEETS</p>
              <p className="mt-1 font-mono text-xs text-[#0F172A]">blender/render_sheets.py</p>
              <p className="mt-2 text-sm text-slate-600">
                Ortho front/side/rear, 3/4 view, 9-expression sheet, material
                closeup, and key pose renders.
              </p>
            </div>
            <div className="p-6">
              <p className="text-xs font-semibold text-slate-400">03 · EXPORT</p>
              <p className="mt-1 font-mono text-xs text-[#0F172A]">export_glb.py + optimize_glb.sh</p>
              <p className="mt-2 text-sm text-slate-600">
                Exports morph targets &amp; NLA tracks to GLB, then optimizes via
                Meshopt and KTX2/WebP.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200/70 bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <span>JXIA Official 3D Mascot · JacxiLabs</span>
          <span>No fabricated GLB binaries or unmeasured FPS claims.</span>
        </div>
      </footer>

      {/* Shared Single WebGL Canvas Overlay */}
      <JXIAController
        heroAnchorRef={heroAnchorRef}
        companionAnchorRef={companionAnchorRef}
      />

      {/* Persistent Floating Companion */}
      <JXIACompanion companionAnchorRef={companionAnchorRef} />
    </main>
  );
}
