import { site } from "./site-data";
import { siteBaseUrl } from "./site-metadata";
import { openingHoursSpecification } from "./structured-data";

/**
 * The digital business card at /card. Everything comes from site-data.ts, so the card, the
 * saved contact (.vcf) and the rest of the site always show the same details.
 */

export const CARD_PATH = "/card";
export const VCARD_PATH = "/card/novaro-solution.vcf";

const phoneDigits = site.phone.replace(/\D/g, "");
const { latitude, longitude } = site.geo;

export function cardUrl(): string {
  return `${siteBaseUrl()}${CARD_PATH}`;
}

/** Host and path without the scheme, for showing under the QR code. */
export function cardDisplayUrl(): string {
  return cardUrl().replace(/^https?:\/\/(www\.)?/, "");
}

export function websiteDisplay(): string {
  return siteBaseUrl().replace(/^https?:\/\/(www\.)?/, "");
}

export const cardLinks = {
  call: `tel:+${phoneDigits}`,
  whatsapp: `https://wa.me/${phoneDigits}?text=${encodeURIComponent(
    `Hi ${site.name}, I got your digital card and would like to talk about a project.`,
  )}`,
  email: `mailto:${site.email}?subject=${encodeURIComponent("Enquiry from your digital card")}`,
  directions: `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`,
};

/** Address lines for the card: street first, then town, state and postcode. */
export function cardAddressLines(): [string, string] {
  return [
    site.geo.streetAddress,
    `${site.geo.addressLocality}, ${site.geo.addressRegion} ${site.geo.postalCode}, India`,
  ];
}

/** Studio hours for the card's live open-now badge: days 0 (Sunday)–6, minutes after midnight. */
export type StudioHours = { days: number[]; opens: number; closes: number; utcOffset: number };

const DAY_INDEX: Record<string, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

/** The same hours as the site's structured data, in IST (UTC+5:30, no daylight saving). */
export function studioHours(): StudioHours {
  const spec = openingHoursSpecification();
  const minutes = (time: string) => {
    const [hours, mins] = time.split(":").map(Number);
    return hours * 60 + mins;
  };
  return {
    days: spec.dayOfWeek.map((day) => DAY_INDEX[day]),
    opens: minutes(spec.opens),
    closes: minutes(spec.closes),
    utcOffset: 330,
  };
}

export type CardSocial = { id: "linkedin" | "instagram" | "x" | "github"; label: string; href: string };

const socialLabels: Record<CardSocial["id"], string> = {
  linkedin: "LinkedIn",
  instagram: "Instagram",
  x: "X",
  github: "GitHub",
};

/** Social profiles that are set ("#" means not set yet). */
export function cardSocials(): CardSocial[] {
  return (Object.keys(socialLabels) as CardSocial["id"][])
    .map((id) => ({ id, label: socialLabels[id], href: site.social[id] as string }))
    .filter((social) => social.href && social.href !== "#");
}

// ── vCard 3.0 ────────────────────────────────────────────────────────────────

/** Escape a text value (RFC 2426 §4): backslash, comma, semicolon and newline. */
function escapeText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

/** Fold a content line at 75 octets without splitting a UTF-8 character (RFC 2425 §5.8.1). */
function foldLine(line: string): string {
  const parts: string[] = [];
  let current = "";
  let bytes = 0;
  for (const char of line) {
    const size = Buffer.byteLength(char, "utf8");
    // Continuation lines start with a space, which counts toward their 75 octets.
    const limit = parts.length === 0 ? 75 : 74;
    if (bytes + size > limit) {
      parts.push(current);
      current = "";
      bytes = 0;
    }
    current += char;
    bytes += size;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

/** The company contact as a vCard that iPhone and Android contacts both import. */
export function buildVCard(photoJpegBase64?: string | null): string {
  const base = siteBaseUrl();
  const note = [
    site.tagline,
    site.description,
    `Hours: ${site.businessHours}`,
    `Digital card: ${cardUrl()}`,
  ].join("\n");

  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    // A company contact: no person's name, and iPhone files it under the company.
    "N:;;;;",
    `FN:${escapeText(site.name)}`,
    `ORG:${escapeText(site.name)}`,
    "X-ABShowAs:COMPANY",
    `TEL;TYPE=WORK,VOICE:${site.phone}`,
    `EMAIL;TYPE=INTERNET,WORK:${site.email}`,
    `URL;TYPE=WORK:${base}`,
    // PO box; extended address; street; town; state; postcode; country
    `ADR;TYPE=WORK:${[
      "",
      "",
      site.geo.streetAddress,
      site.geo.addressLocality,
      site.geo.addressRegion,
      site.geo.postalCode,
      "India",
    ]
      .map(escapeText)
      .join(";")}`,
    `GEO:${site.geo.latitude};${site.geo.longitude}`,
    ...cardSocials().map((social) => `X-SOCIALPROFILE;TYPE=${social.id}:${social.href}`),
    `NOTE:${escapeText(note)}`,
    ...(photoJpegBase64 ? [`PHOTO;ENCODING=b;TYPE=JPEG:${photoJpegBase64}`] : []),
    "END:VCARD",
  ];

  return lines.map(foldLine).join("\r\n") + "\r\n";
}
