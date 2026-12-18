"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useJXIAStore } from "@/store/jxiaStore";

/**
 * JXIAGreeting
 * Contextual greeting bubble displayed above the floating companion.
 */
export function JXIAGreeting() {
  const greetingVisible = useJXIAStore((s) => s.greetingVisible);
  const greetingMessage = useJXIAStore((s) => s.greetingMessage);
  const setGreetingVisible = useJXIAStore((s) => s.setGreetingVisible);
  const reducedMotion = useJXIAStore((s) => s.reducedMotion);

  return (
    <AnimatePresence>
      {greetingVisible && (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-auto relative mb-2.5 max-w-[220px] rounded-2xl border border-slate-200/90 bg-white/95 px-3.5 py-2.5 pr-8 text-xs leading-relaxed text-[#0F172A] shadow-lg"
          role="status"
          aria-live="polite"
        >
          <p>{greetingMessage}</p>
          <button
            type="button"
            onClick={() => setGreetingVisible(false)}
            aria-label="Dismiss greeting"
            className="absolute right-2 top-2 rounded-full p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
