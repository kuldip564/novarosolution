"use client";

import { Check, Copy } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type CopyButtonProps = {
  value: string;
  /** What is copied, in lower case: "phone number", "email address". */
  label: string;
};

/** Copies one contact detail, confirms with a tick and a "Copied" tag, and tells screen readers. */
export function CopyButton({ value, label }: CopyButtonProps) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const resetTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
      navigator.vibrate?.(12);
    } catch {
      setState("failed");
    }
    window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setState("idle"), 1800);
  }, [value]);

  const announcement =
    state === "copied" ? `${label[0].toUpperCase()}${label.slice(1)} copied` : state === "failed" ? `Couldn't copy the ${label}` : "";

  return (
    <>
      <button
        type="button"
        className="bcard-copy"
        data-state={state}
        aria-label={`Copy ${label}`}
        title={`Copy ${label}`}
        data-cta
        onClick={copy}
      >
        {state === "copied" ? <Check aria-hidden size={16} strokeWidth={2.4} /> : <Copy aria-hidden size={16} />}
        <span className="bcard-copy-tag" aria-hidden="true">
          {state === "failed" ? "Couldn't copy" : "Copied"}
        </span>
      </button>
      <span className="bcard-sr" role="status">
        {announcement}
      </span>
    </>
  );
}
