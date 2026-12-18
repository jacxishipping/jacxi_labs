"use client";

import { useEffect } from "react";

/** Applies the saved theme before the interface settles. */
export function ThemeInit() {
  useEffect(() => {
    try {
      if (window.localStorage.getItem("jx.theme") === "dark") {
        document.documentElement.dataset.theme = "dark";
      }
    } catch {}
  }, []);
  return null;
}
