"use client";

import React from "react";
import { RotateCcw } from "lucide-react";
import { JXIAGreeting } from "./JXIAGreeting";
import { JXIAPanel } from "./JXIAPanel";
import { useJXIAStore } from "@/store/jxiaStore";

/**
 * JXIACompanion
 * Persistent floating companion (~80px desktop, 64px mobile) anchored bottom-right.
 * Appears smoothly after scrolling past the hero. Shares the single WebGL context
 * via Drei <View track={companionAnchorRef}>.
 */
export function JXIACompanion({
  companionAnchorRef,
}: {
  companionAnchorRef: React.RefObject<HTMLDivElement | null>;
}) {
  const scrolledPastHero = useJXIAStore((s) => s.scrolledPastHero);
  const companionDismissed = useJXIAStore((s) => s.companionDismissed);
  const companionOpen = useJXIAStore((s) => s.companionOpen);
  const toggleCompanionOpen = useJXIAStore((s) => s.toggleCompanionOpen);
  const restoreCompanion = useJXIAStore((s) => s.restoreCompanion);
  const transition = useJXIAStore((s) => s.transition);

  if (!scrolledPastHero) return null;

  if (companionDismissed) {
    return (
      <button
        type="button"
        onClick={restoreCompanion}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-3 py-2 text-xs font-medium text-[#0F172A] shadow-md transition hover:border-[#6366F1] hover:text-[#6366F1]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Restore JXIA
      </button>
    );
  }

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-40 flex flex-col items-end">
      <JXIAPanel />
      {!companionOpen && <JXIAGreeting />}

      <button
        type="button"
        onClick={toggleCompanionOpen}
        onMouseEnter={() => {
          if (!companionOpen) transition("CURIOUS");
        }}
        onMouseLeave={() => {
          if (!companionOpen) transition("IDLE");
        }}
        aria-label={companionOpen ? "Close JXIA panel" : "Open JXIA companion panel"}
        aria-expanded={companionOpen}
        className="pointer-events-auto relative h-16 w-16 overflow-hidden rounded-full border border-slate-200/90 bg-white/90 shadow-[0_12px_32px_rgba(15,23,42,0.12)] backdrop-blur-sm transition hover:scale-105 hover:border-[#6366F1]/60 sm:h-20 sm:w-20"
      >
        {/* Drei <View> DOM Tracking Anchor */}
        <div ref={companionAnchorRef} className="h-full w-full" />
        <span
          className="absolute bottom-1.5 right-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#6366F1]"
          aria-hidden="true"
        />
      </button>
    </div>
  );
}
