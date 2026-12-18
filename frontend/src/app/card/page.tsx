import type { Metadata, Viewport } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { Clock, Globe, Mail, MapPin, Navigation, Phone, UserPlus } from "lucide-react";
import { WhatsAppIcon, SocialIcon } from "@/components/card/BrandIcons";
import { CardShareButtons } from "@/components/card/CardShareButtons";
import {
  cardAddressLines,
  cardDisplayUrl,
  cardLinks,
  cardSocials,
  cardUrl,
  VCARD_PATH,
  websiteDisplay,
} from "@/lib/business-card";
import { site } from "@/lib/site-data";
import { createPageMetadata, siteBaseUrl } from "@/lib/site-metadata";
import "@/styles/card.css";

export const metadata: Metadata = createPageMetadata({
  title: "Digital Business Card",
  description: `Save ${site.name} to your contacts, or call, WhatsApp, email or get directions to our Gandhinagar studio in one tap.`,
  path: "/card",
  ogEyebrow: "Digital business card",
  ogHeadline: `${site.name} · ${site.tagline}`,
  // A sharing page with the same details as /contact: keep it out of search results.
  noIndex: true,
});

export const viewport: Viewport = {
  themeColor: "#05080f",
};

/** Two-tone QR code as inline SVG, made at build time. High error correction leaves room for the logo. */
async function qrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: 0,
    color: { dark: "#0a1730ff", light: "#ffffffff" },
  });
}

export default async function CardPage() {
  const url = cardUrl();
  const qr = await qrSvg(url);
  const [street, town] = cardAddressLines();
  const socials = cardSocials();

  return (
    <main className="bcard-page" data-cta-location="card">
      <article className="bcard" aria-labelledby="bcard-name">
        <header className="bcard-head">
          <div className="bcard-cover" aria-hidden="true" />
          <div className="bcard-logo">
            {/* Plain img keeps the transparent logo crisp on the tile. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={site.brandIcon} alt="" width={46} height={60} decoding="async" />
          </div>
          <p className="bcard-eyebrow">Digital business card</p>
          <h1 id="bcard-name">{site.name}</h1>
          <p className="bcard-tagline">{site.tagline}</p>
          <p className="bcard-lede">
            Custom software, AI systems and digital marketing for companies in India and worldwide.
          </p>
        </header>

        <a className="bcard-save" href={VCARD_PATH} data-cta="primary">
          <UserPlus aria-hidden size={20} />
          Save contact
        </a>

        <nav className="bcard-actions" aria-label={`Contact ${site.name}`}>
          <a href={cardLinks.call}>
            <span className="bcard-action-icon">
              <Phone aria-hidden size={22} />
            </span>
            Call
          </a>
          <a href={cardLinks.whatsapp} target="_blank" rel="noopener noreferrer">
            <span className="bcard-action-icon bcard-action-icon--wa">
              <WhatsAppIcon />
            </span>
            WhatsApp
          </a>
          <a href={cardLinks.email}>
            <span className="bcard-action-icon">
              <Mail aria-hidden size={22} />
            </span>
            Email
          </a>
          <a href={cardLinks.directions} target="_blank" rel="noopener noreferrer" data-cta>
            <span className="bcard-action-icon">
              <Navigation aria-hidden size={22} />
            </span>
            Directions
          </a>
        </nav>

        <ul className="bcard-details">
          <li>
            <a href={cardLinks.call}>
              <span className="bcard-detail-icon">
                <Phone aria-hidden size={18} />
              </span>
              <span>
                <small>Phone</small>
                {site.phone}
              </span>
            </a>
          </li>
          <li>
            <a href={cardLinks.email}>
              <span className="bcard-detail-icon">
                <Mail aria-hidden size={18} />
              </span>
              <span>
                <small>Email</small>
                {site.email}
              </span>
            </a>
          </li>
          <li>
            <a href={siteBaseUrl()} data-cta>
              <span className="bcard-detail-icon">
                <Globe aria-hidden size={18} />
              </span>
              <span>
                <small>Website</small>
                {websiteDisplay()}
              </span>
            </a>
          </li>
          <li>
            <a href={cardLinks.directions} target="_blank" rel="noopener noreferrer" data-cta>
              <span className="bcard-detail-icon">
                <MapPin aria-hidden size={18} />
              </span>
              <span>
                <small>Studio</small>
                {street}
                <br />
                {town}
              </span>
            </a>
          </li>
          <li>
            <div>
              <span className="bcard-detail-icon">
                <Clock aria-hidden size={18} />
              </span>
              <span>
                <small>Hours</small>
                {site.businessHours}
              </span>
            </div>
          </li>
        </ul>

        {socials.length > 0 && (
          <ul className="bcard-social" aria-label="Social profiles">
            {socials.map((social) => (
              <li key={social.id}>
                <a href={social.href} target="_blank" rel="noopener noreferrer" data-cta>
                  <SocialIcon id={social.id} />
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
        )}

        <section className="bcard-share" aria-labelledby="bcard-share-title">
          <h2 id="bcard-share-title">Share this card</h2>
          <div className="bcard-qr" role="img" aria-label={`QR code that opens ${cardDisplayUrl()}`}>
            <div className="bcard-qr-code" dangerouslySetInnerHTML={{ __html: qr }} />
            <span className="bcard-qr-logo" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={site.brandMark} alt="" width={26} height={34} decoding="async" />
            </span>
          </div>
          <p className="bcard-share-hint">
            Scan with a phone camera to open <strong>{cardDisplayUrl()}</strong>
          </p>
          <CardShareButtons
            url={url}
            title={`${site.name} digital business card`}
            text={`${site.name}: ${site.tagline}. Save our contact details:`}
          />
        </section>

        <footer className="bcard-foot">
          <Link href="/">Visit the {site.name} website</Link>
        </footer>
      </article>
    </main>
  );
}
