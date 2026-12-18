"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { useJXIAStore } from "@/store/jxiaStore";

export function CopyValue({ value, label, compact = false }: { value: string; label: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      useJXIAStore.getState().transition("HAPPY", { force: true, message: "Copied to clipboard." });
      window.setTimeout(() => setCopied(false), 1600);
    } catch {}
  }

  return (
    <button
      type="button"
      className={`copy-value${compact ? " copy-value--compact" : ""}${copied ? " is-copied" : ""}`}
      onClick={copy}
      aria-label={`${copied ? "Copied" : "Copy"} ${label}`}
    >
      {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
      {!compact && <span>{copied ? "Copied" : value}</span>}
    </button>
  );
}
