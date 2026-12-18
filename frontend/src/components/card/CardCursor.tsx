"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { useAfterLoad } from "@/lib/use-after-load";

const Cursor = dynamic(() => import("@/components/Cursor").then((mod) => mod.Cursor), {
  ssr: false,
  loading: () => null,
});

/** Mouse or trackpad, and motion allowed: the same devices that get the cursor on the main site. */
const QUERY = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/**
 * The main site's cursor (a dot and a trailing ring that grows over links and buttons) on the
 * card. It loads after the page has settled, as it does on the rest of the site, and the
 * wrapper keeps it in the dark-theme colours, since the card is always dark.
 */
export function CardCursor() {
  const finePointer = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
  const idle = useAfterLoad(finePointer, 400);

  if (!idle) return null;
  return (
    <div className="bcard-cursor">
      <Cursor />
    </div>
  );
}
