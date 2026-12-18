"use client";

import { useEffect, useRef } from "react";

/**
 * Scroll drift for the card's background in browsers without CSS scroll-driven animations
 * (animation-timeline). Where they exist the CSS does it all and this does nothing. Elsewhere it
 * publishes the page's scroll progress, 0 to 1, as --bscene-p on the scene, and the CSS seeks
 * the same paused animations to that point.
 */
export function SceneScroll() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const scene = ref.current?.parentElement;
    if (!scene) return;
    if (CSS.supports("animation-timeline: scroll()")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    scene.dataset.scroll = "js";
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      scene.style.setProperty("--bscene-p", progress.toFixed(4));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      delete scene.dataset.scroll;
    };
  }, []);

  return <span ref={ref} hidden />;
}
