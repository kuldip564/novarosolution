"use client";

import { useSyncExternalStore } from "react";
import type { StudioHours } from "@/lib/business-card";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MINUTE = 60_000;

/** Re-read the clock every 20 s and when the tab comes back into view. */
function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 20_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

const currentMinute = () => Math.floor(Date.now() / MINUTE);

/** 600 → "10 AM", 1170 → "7:30 PM". */
function clock(minutes: number): string {
  const hour = Math.floor(minutes / 60) % 24;
  const minute = minutes % 60;
  const time = minute ? `${hour % 12 || 12}:${String(minute).padStart(2, "0")}` : `${hour % 12 || 12}`;
  return `${time} ${hour < 12 ? "AM" : "PM"}`;
}

type Status = { state: "open" | "soon" | "closed"; text: string };

/** Open or closed at the studio right now, and when that changes. */
function studioStatus(hours: StudioHours, epochMinute: number): Status {
  const studioMinute = epochMinute + hours.utcOffset;
  const day = new Date(studioMinute * MINUTE).getUTCDay();
  const now = studioMinute % 1440;

  if (hours.days.includes(day) && now >= hours.opens && now < hours.closes) {
    const left = hours.closes - now;
    return left <= 60
      ? { state: "soon", text: `Open now · closes in ${left} min` }
      : { state: "open", text: `Open now · closes ${clock(hours.closes)} IST` };
  }

  for (let ahead = 0; ahead < 8; ahead += 1) {
    const next = (day + ahead) % 7;
    if (!hours.days.includes(next) || (ahead === 0 && now >= hours.opens)) continue;
    const when = ahead === 0 ? "" : ahead === 1 ? "tomorrow " : `${DAY_NAMES[next]} `;
    return { state: "closed", text: `Closed · opens ${when}${clock(hours.opens)} IST` };
  }
  return { state: "closed", text: "Closed" };
}

/** Today's studio hours in the visitor's own time zone, or null when they are on IST. */
function visitorHours(hours: StudioHours, epochMinute: number): string | null {
  const today = new Date(epochMinute * MINUTE);
  if (-today.getTimezoneOffset() === hours.utcOffset) return null;
  const studioMinute = epochMinute + hours.utcOffset;
  const studioMidnight = studioMinute - (studioMinute % 1440) - hours.utcOffset;
  const format = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
  const at = (minutes: number) => format.format(new Date((studioMidnight + minutes) * MINUTE));
  return `${at(hours.opens)} – ${at(hours.closes)} your time`;
}

/** Live "Open now · closes 7 PM IST" badge for the card's hours row. Empty until the page runs. */
export function OpenStatus({ hours }: { hours: StudioHours }) {
  const minute = useSyncExternalStore(subscribe, currentMinute, () => null);

  if (minute === null) {
    return <span className="bcard-open" data-state="pending" aria-hidden="true" />;
  }

  const status = studioStatus(hours, minute);
  const local = visitorHours(hours, minute);
  return (
    <>
      <span className="bcard-open" data-state={status.state}>
        <span className="bcard-open-dot" aria-hidden="true" />
        {status.text}
      </span>
      {local && <span className="bcard-open-local">{local}</span>}
    </>
  );
}
