"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type WipeState = "shown" | "covered" | "wiping";

/**
 * The BLUE cover over an About photo, pulled off once as the photo scrolls into view. It
 * starts "shown" (no cover), so the photo survives no JS and reduced motion, and a photo that
 * is already on screen at load is never covered. It covers only while its figure is off
 * screen, then plays once the figure is 40% visible.
 */
export function PhotoWipe() {
  const ref = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<WipeState>("shown");

  useEffect(() => {
    // The span is `display: none` until it covers, so watch the figure it sits in.
    const figure = ref.current?.parentElement;
    if (!figure || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          setState("covered");
          return;
        }
        if (entry.intersectionRatio < 0.4) return;
        observer.disconnect();
        setState((current) => (current === "covered" ? "wiping" : current));
      },
      { threshold: [0, 0.4] }
    );

    observer.observe(figure);
    return () => observer.disconnect();
  }, []);

  return (
    <span
      ref={ref}
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 origin-right bg-primary motion-reduce:hidden",
        state === "shown" && "hidden",
        state === "wiping" && "animate-photo-wipe"
      )}
    />
  );
}
