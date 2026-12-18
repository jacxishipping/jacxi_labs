"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Minimize2, Sparkles, X } from "lucide-react";
import {
  JXIAExpression,
  JXIAState,
  useJXIAStore,
} from "@/store/jxiaStore";

const STATE_ACTIONS: { label: string; state: JXIAState }[] = [
  { label: "Idle", state: "IDLE" },
  { label: "Greet", state: "GREETING" },
  { label: "Curious", state: "CURIOUS" },
  { label: "Think", state: "THINKING" },
  { label: "Listen", state: "LISTENING" },
  { label: "Explain", state: "EXPLAINING" },
  { label: "Happy", state: "HAPPY" },
  { label: "Sleep", state: "SLEEPING" },
];

const EXPRESSIONS: JXIAExpression[] = [
  "Neutral",
  "Happy",
  "Curious",
  "Surprised",
  "Thinking",
  "Excited",
  "Sad",
  "Sleepy",
  "Listening",
];

/**
 * JXIAPanel
 * Extensible click-to-expand companion panel (zero AI backend required).
 */
export function JXIAPanel() {
  const companionOpen = useJXIAStore((s) => s.companionOpen);
  const state = useJXIAStore((s) => s.state);
  const expression = useJXIAStore((s) => s.expression);
  const glbAvailable = useJXIAStore((s) => s.glbAvailable);
  const reducedMotion = useJXIAStore((s) => s.reducedMotion);
  const transition = useJXIAStore((s) => s.transition);
  const triggerPoint = useJXIAStore((s) => s.triggerPoint);
  const celebrate = useJXIAStore((s) => s.celebrate);
  const setCompanionOpen = useJXIAStore((s) => s.setCompanionOpen);
  const dismissCompanion = useJXIAStore((s) => s.dismissCompanion);

  return (
    <AnimatePresence>
      {companionOpen && (
        <motion.aside
          initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.96 }}
          transition={{ duration: 0.22 }}
          className="pointer-events-auto mb-3 w-[300px] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white/95 p-4 text-[#0F172A] shadow-2xl backdrop-blur-md"
          aria-label="JXIA mascot controls"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-semibold tracking-tight">JXIA Companion</h2>
              <p className="text-[11px] text-slate-500">
                {glbAvailable ? "GLB Model Loaded" : "Procedural Ceramic Fallback"}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCompanionOpen(false)}
                aria-label="Minimize panel"
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                <Minimize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={dismissCompanion}
                aria-label="Dismiss companion"
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-rose-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* State Machine Controls */}
          <div className="mt-3">
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              State Machine
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {STATE_ACTIONS.map((item) => {
                const active = state === item.state;
                return (
                  <button
                    key={item.state}
                    type="button"
                    onClick={() => transition(item.state, { force: true })}
                    className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                      active
                        ? "bg-[#6366F1] text-white shadow-sm"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Directional Pointing & Celebrate */}
          <div className="mt-3 flex gap-1.5">
            <button
              type="button"
              onClick={() => triggerPoint("left")}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-medium text-slate-700 transition hover:border-[#6366F1] hover:text-[#6366F1]"
            >
              <ArrowLeft className="h-3 w-3" />
              Point L
            </button>
            <button
              type="button"
              onClick={() => triggerPoint("right")}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-medium text-slate-700 transition hover:border-[#6366F1] hover:text-[#6366F1]"
            >
              Point R
              <ArrowRight className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={celebrate}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#0F172A] px-2 py-1.5 text-[11px] font-medium text-white transition hover:bg-slate-800"
            >
              <Sparkles className="h-3 w-3 text-[#8B5CF6]" />
              Dance
            </button>
          </div>

          {/* Facial Expression Selector */}
          <div className="mt-3">
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Expression ({expression})
            </p>
            <div className="flex flex-wrap gap-1">
              {EXPRESSIONS.map((expr) => (
                <button
                  key={expr}
                  type="button"
                  onClick={() =>
                    transition(state, { force: true, expression: expr })
                  }
                  className={`rounded-full px-2.5 py-1 text-[10px] font-medium transition ${
                    expression === expr
                      ? "bg-[#8B5CF6] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {expr}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-3 border-t border-slate-100 pt-2.5 text-[10px] leading-snug text-slate-400">
            Local control panel — no external AI backend required. Extensible for
            future JacxiLabs tool integrations.
          </p>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
