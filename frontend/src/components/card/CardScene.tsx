import type { CSSProperties } from "react";
import { SceneScroll } from "./SceneScroll";

/**
 * Background for /card: five objects for what Novaro does, modelled and rendered in Blender
 * (scripts/card-3d), floating around the card, with CSS light around them: a gyroscope of
 * rings behind the card, glowing orbs, light specks and a grid floor.
 *
 * The scene scrolls with depth: as the page scrolls, every layer drifts up at its own speed
 * (objects fastest, the sky slowest) and the floor slides forward. That is a CSS
 * scroll-driven animation the GPU runs on its own (styles/card-scene.css); SceneScroll
 * stands in for browsers without one.
 */

/** Rendered objects, in public/images/card. Width and height are the WebP files' own. */
const OBJECTS = [
  { name: "code", width: 440, height: 251 }, // web & app engineering
  { name: "chip", width: 440, height: 336 }, // AI & machine learning
  { name: "chart", width: 440, height: 393 }, // digital marketing
  { name: "phone", width: 205, height: 440 }, // mobile products
  { name: "cloud", width: 440, height: 271 }, // cloud & DevOps
] as const;

/**
 * Deterministic pseudo-random points, so the server and every visit draw the same sky. They
 * fill more than one screen height, since the layer drifts up while the page scrolls.
 */
function specks(count: number, seed: number, color: string, size: number, heightVh: number): string {
  let state = seed;
  const next = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  return Array.from({ length: count }, () => {
    const x = (next() * 100).toFixed(1);
    const y = (next() * heightVh).toFixed(1);
    return `${x}vw ${y}vh 0 ${size}px ${color}`;
  }).join(", ");
}

const specksNear: CSSProperties = { boxShadow: specks(36, 7, "rgba(143, 228, 255, 0.55)", 0.6, 140) };
const specksFar: CSSProperties = { boxShadow: specks(50, 19, "rgba(255, 255, 255, 0.35)", 0, 125) };

export function CardScene() {
  return (
    <div className="bscene" aria-hidden="true">
      <div className="bscene-layer bscene-drift bscene-layer--light">
        <div className="bscene-orb bscene-orb--a" />
        <div className="bscene-orb bscene-orb--b" />
      </div>
      <div className="bscene-layer bscene-drift bscene-layer--far">
        <div className="bscene-specks bscene-specks--far" style={specksFar} />
      </div>
      <div className="bscene-layer bscene-drift bscene-layer--near">
        <div className="bscene-specks bscene-specks--near" style={specksNear} />
      </div>

      <div className="bscene-gyro bscene-drift">
        <div className="bscene-gyro-inner">
          <span className="bscene-ring bscene-ring--1" />
          <span className="bscene-ring bscene-ring--2" />
          <span className="bscene-ring bscene-ring--3" />
        </div>
      </div>

      {OBJECTS.map(({ name, width, height }) => (
        <div key={name} className={`bscene-obj bscene-drift bscene-obj--${name}`}>
          {/* Plain img: already sized WebP. Lazy, so objects below the screen load when needed. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/images/card/${name}.webp`}
            alt=""
            width={width}
            height={height}
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        </div>
      ))}

      <div className="bscene-floor" />
      <SceneScroll />
    </div>
  );
}
