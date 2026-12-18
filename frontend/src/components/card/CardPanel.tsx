"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Controls that ripple where they are pressed. */
const RIPPLE = ".bcard-save, .bcard-actions a, .bcard-details a, .bcard-btn, .bcard-social a";
/** Controls with a glow that follows the mouse inside them. */
const GLOW = ".bcard-save, .bcard-actions a, .bcard-details li, .bcard-btn, .bcard-social a";

type CardPanelProps = {
  children: ReactNode;
  labelledBy: string;
};

/**
 * The card's contact panel. With a mouse, light follows the pointer across the panel, along its
 * edge and inside the control under it (CSS variables --bc-sx/--bc-sy and --mx/--my); every press
 * ripples out from the finger or pointer. The markup inside stays server-rendered.
 */
export function CardPanel({ children, labelledBy }: CardPanelProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let frame = 0;
    let panelX = 0;
    let panelY = 0;
    let glow: HTMLElement | null = null;
    let glowX = 0;
    let glowY = 0;

    const paint = () => {
      frame = 0;
      panel.style.setProperty("--bc-sx", `${panelX}px`);
      panel.style.setProperty("--bc-sy", `${panelY}px`);
      glow?.style.setProperty("--mx", `${glowX}px`);
      glow?.style.setProperty("--my", `${glowY}px`);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = panel.getBoundingClientRect();
      panelX = event.clientX - box.left;
      panelY = event.clientY - box.top;
      glow = (event.target as Element).closest<HTMLElement>(GLOW);
      if (glow) {
        const area = glow.getBoundingClientRect();
        glowX = event.clientX - area.left;
        glowY = event.clientY - area.top;
      }
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const onEnter = (event: PointerEvent) => {
      if (event.pointerType !== "touch") panel.dataset.lit = "";
    };

    const onLeave = () => {
      delete panel.dataset.lit;
    };

    const onDown = (event: PointerEvent) => {
      if (reduceMotion.matches || event.button > 0) return;
      const target = (event.target as Element).closest<HTMLElement>(RIPPLE);
      if (!target) return;
      const box = target.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const radius = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
      const ripple = document.createElement("span");
      ripple.className = "bcard-ripple";
      ripple.setAttribute("aria-hidden", "true");
      ripple.style.cssText = `left:${x - radius}px;top:${y - radius}px;width:${radius * 2}px;height:${radius * 2}px`;
      target.append(ripple);
      ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
      window.setTimeout(() => ripple.remove(), 1200);
    };

    panel.addEventListener("pointermove", onMove, { passive: true });
    panel.addEventListener("pointerenter", onEnter);
    panel.addEventListener("pointerleave", onLeave);
    panel.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      panel.removeEventListener("pointermove", onMove);
      panel.removeEventListener("pointerenter", onEnter);
      panel.removeEventListener("pointerleave", onLeave);
      panel.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <article ref={ref} className="bcard" aria-labelledby={labelledBy}>
      {children}
    </article>
  );
}
