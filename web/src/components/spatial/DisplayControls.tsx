"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, List, Settings2 } from "lucide-react";
import { destinations } from "@/data/destinations";

export type ThemeChoice = "light" | "dark";

function useDismissable(open: boolean, setOpen: (value: boolean) => void) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, setOpen]);

  return rootRef;
}

export function DestinationMenu() {
  const [open, setOpen] = useState(false);
  const rootRef = useDismissable(open, setOpen);

  return (
    <div className="display-controls destination-menu" ref={rootRef}>
      <button
        type="button"
        className="header-mode display-toggle"
        aria-expanded={open}
        aria-controls="destination-menu-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <List size={14} aria-hidden="true" />
        Index
      </button>
      {open && (
        <nav className="display-panel destination-menu-panel" id="destination-menu-panel" aria-label="Six destinations">
          {destinations.map((destination) => (
            <a key={destination.slug} className="destination-menu-link" href={`/${destination.slug}`}>
              <span>{destination.index}</span>
              {destination.label}
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          ))}
        </nav>
      )}
    </div>
  );
}

type Props = {
  textFirst: boolean;
  quietMotion: boolean;
  reducedMotion: boolean;
  theme: ThemeChoice;
  tipsEnabled: boolean;
  soundEnabled: boolean;
  onTextFirst: (value: boolean) => void;
  onQuietMotion: (value: boolean) => void;
  onTheme: (value: ThemeChoice) => void;
  onTips: (value: boolean) => void;
  onSound: (value: boolean) => void;
};

export function DisplayControls({
  textFirst,
  quietMotion,
  reducedMotion,
  theme,
  tipsEnabled,
  soundEnabled,
  onTextFirst,
  onQuietMotion,
  onTheme,
  onTips,
  onSound,
}: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useDismissable(open, setOpen);

  return (
    <div className="display-controls" ref={rootRef}>
      <button
        type="button"
        className="header-mode display-toggle"
        aria-expanded={open}
        aria-controls="display-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <Settings2 size={14} aria-hidden="true" />
        Display
      </button>
      {open && (
        <div className="display-panel" id="display-panel" role="group" aria-label="Display options">
          <button type="button" className="display-option" aria-pressed={textFirst} onClick={() => onTextFirst(!textFirst)}>
            <span>Simple view</span>
            <span className="display-state">{textFirst ? "On" : "Off"}</span>
          </button>
          <button
            type="button"
            className="display-option"
            aria-pressed={quietMotion || reducedMotion}
            disabled={reducedMotion}
            onClick={() => onQuietMotion(!quietMotion)}
          >
            <span>Reduce motion</span>
            <span className="display-state">{reducedMotion ? "System" : quietMotion ? "On" : "Off"}</span>
          </button>
          <button type="button" className="display-option" aria-pressed={theme === "dark"} onClick={() => onTheme(theme === "dark" ? "light" : "dark")}>
            <span>Nocturne theme</span>
            <span className="display-state">{theme === "dark" ? "On" : "Off"}</span>
          </button>
          <button type="button" className="display-option" aria-pressed={tipsEnabled} onClick={() => onTips(!tipsEnabled)}>
            <span>JXIA tips</span>
            <span className="display-state">{tipsEnabled ? "On" : "Off"}</span>
          </button>
          <button type="button" className="display-option" aria-pressed={soundEnabled} onClick={() => onSound(!soundEnabled)}>
            <span>Sound</span>
            <span className="display-state">{soundEnabled ? "On" : "Off"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
