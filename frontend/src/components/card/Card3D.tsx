"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/** Other parts of the page flip the card with this event; detail.side picks a side, none toggles. */
export const CARD_FLIP_EVENT = "bcard:flip";
export type CardFlipDetail = { side?: "front" | "back" };

type Card3DProps = {
  id?: string;
  front: ReactNode;
  back: ReactNode;
};

const MAX_TILT_X = 10; // degrees, top/bottom
const MAX_TILT_Y = 14; // degrees, left/right

function clamp(value: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, value));
}

/**
 * A business card in CSS 3D. It tilts toward the mouse, follows the phone's tilt where the
 * browser allows that without a permission prompt (Android), floats on its own elsewhere, and
 * flips to its back on tap. Under prefers-reduced-motion it only flips, with no animation.
 */
export function Card3D({ id, front, back }: Card3DProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);

  const toggle = useCallback(() => setFlipped((current) => !current), []);

  useEffect(() => {
    const onFlip = (event: Event) => {
      const side = (event as CustomEvent<CardFlipDetail>).detail?.side;
      setFlipped((current) => (side ? side === "back" : !current));
    };
    window.addEventListener(CARD_FLIP_EVENT, onFlip);
    return () => window.removeEventListener(CARD_FLIP_EVENT, onFlip);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let next = { rx: 0, ry: 0, mx: 50, my: 50 };

    const apply = () => {
      frame = 0;
      stage.style.setProperty("--rx", next.rx.toFixed(2));
      stage.style.setProperty("--ry", next.ry.toFixed(2));
      stage.style.setProperty("--mx", `${next.mx.toFixed(1)}%`);
      stage.style.setProperty("--my", `${next.my.toFixed(1)}%`);
    };
    const schedule = (values: typeof next) => {
      next = values;
      if (!frame) frame = window.requestAnimationFrame(apply);
    };

    // Mouse and pen: tilt toward the pointer. Measured on the stage, which never moves.
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = stage.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
      stage.dataset.tilting = "";
      schedule({
        rx: (0.5 - py) * 2 * MAX_TILT_X,
        ry: (px - 0.5) * 2 * MAX_TILT_Y,
        mx: px * 100,
        my: py * 100,
      });
    };
    const onPointerLeave = () => {
      delete stage.dataset.tilting;
      schedule({ rx: 0, ry: 0, mx: 50, my: 50 });
    };
    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerleave", onPointerLeave);

    // Phones: follow the device's tilt, relative to how it was held when the page opened.
    // iPhone needs a permission prompt for this, so there the card floats instead.
    const orientation = window.DeviceOrientationEvent as unknown as
      | { requestPermission?: () => Promise<string> }
      | undefined;
    const useGyro =
      !!orientation &&
      typeof orientation.requestPermission !== "function" &&
      window.matchMedia("(hover: none)").matches;
    let baseline: { beta: number; gamma: number } | null = null;

    const onOrientation = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return;
      if (!baseline) {
        baseline = { beta: event.beta, gamma: event.gamma };
        stage.dataset.motion = "";
      }
      const ry = clamp((event.gamma - baseline.gamma) * 0.7, MAX_TILT_Y);
      const rx = clamp(-(event.beta - baseline.beta) * 0.5, MAX_TILT_X);
      schedule({ rx, ry, mx: 50 + (ry / MAX_TILT_Y) * 40, my: 50 - (rx / MAX_TILT_X) * 40 });
    };
    if (useGyro) window.addEventListener("deviceorientation", onOrientation);

    return () => {
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerleave", onPointerLeave);
      if (useGyro) window.removeEventListener("deviceorientation", onOrientation);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="bcard3d" id={id} ref={stageRef} data-flipped={flipped ? "" : undefined}>
      <div className="bcard3d-float">
        <div className="bcard3d-tilt">
          <div className="bcard3d-flipper">
            <div className="bcard3d-face bcard3d-front">{front}</div>
            <div className="bcard3d-face bcard3d-back" aria-hidden={!flipped}>
              {back}
            </div>
          </div>
          <button
            type="button"
            className="bcard3d-flip"
            onClick={toggle}
            aria-label={flipped ? "Turn the card to the front" : "Flip the card to show the QR code"}
            data-cta
          />
        </div>
      </div>
      <div className="bcard3d-shadow" aria-hidden="true" />
      <p className="bcard3d-hint" aria-hidden="true">
        {flipped ? "Tap the card to turn it back" : "Tap the card to flip it · QR code on the back"}
      </p>
    </div>
  );
}
