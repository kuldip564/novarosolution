"use client";

import { Check, Copy, QrCode, Share2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CARD_FLIP_EVENT, type CardFlipDetail } from "./Card3D";

type CardShareButtonsProps = {
  url: string;
  /** id of the 3D card, which shows the QR code on its back. */
  cardId: string;
  title: string;
  text: string;
};

const subscribeNever = () => () => {};

/** Show the QR code (on the 3D card's back), the phone's own share sheet where there is one, and copy link. */
export function CardShareButtons({ url, cardId, title, text }: CardShareButtonsProps) {
  const canShare = useSyncExternalStore(
    subscribeNever,
    () => typeof navigator.share === "function",
    () => false,
  );
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const resetTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  const showStatus = useCallback((next: "copied" | "failed") => {
    setStatus(next);
    window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setStatus("idle"), 2400);
  }, []);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(url);
      showStatus("copied");
    } catch {
      showStatus("failed");
    }
  }, [showStatus, url]);

  const share = useCallback(async () => {
    try {
      await navigator.share({ title, text, url });
    } catch (error) {
      // Closing the share sheet is not an error; anything else falls back to copying.
      if (error instanceof DOMException && error.name === "AbortError") return;
      await copy();
    }
  }, [copy, text, title, url]);

  const showQr = useCallback(() => {
    window.dispatchEvent(new CustomEvent<CardFlipDetail>(CARD_FLIP_EVENT, { detail: { side: "back" } }));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(cardId)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  }, [cardId]);

  return (
    <div className="bcard-share-btns">
      <button type="button" className="bcard-btn bcard-btn--wide" onClick={showQr} data-cta>
        <QrCode aria-hidden size={18} />
        Show QR code
      </button>
      {canShare && (
        <button type="button" className="bcard-btn" onClick={share} data-cta>
          <Share2 aria-hidden size={18} />
          Share card
        </button>
      )}
      <button type="button" className="bcard-btn" onClick={copy} data-cta>
        {status === "copied" ? <Check aria-hidden size={18} /> : <Copy aria-hidden size={18} />}
        {status === "copied" ? "Link copied" : "Copy link"}
      </button>
      <p className="bcard-share-status" role="status">
        {status === "failed" ? `Copy failed. The link is ${url}` : ""}
      </p>
    </div>
  );
}
