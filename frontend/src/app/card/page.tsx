import type { Metadata, Viewport } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { Clock, Globe, Mail, MapPin, Navigation, Nfc, Phone, UserPlus } from "lucide-react";
import { WhatsAppIcon, SocialIcon } from "@/components/card/BrandIcons";
import { Card3D } from "@/components/card/Card3D";
import { CardCursor } from "@/components/card/CardCursor";
import { CardPanel } from "@/components/card/CardPanel";
import { CardScene } from "@/components/card/CardScene";
import { CardShareButtons } from "@/components/card/CardShareButtons";
import { CopyButton } from "@/components/card/CopyButton";
import { OpenStatus } from "@/components/card/OpenStatus";
import {
  CARD_PATH,
  cardAddressLines,
  cardDisplayUrl,
  cardLinks,
  cardSocials,
  studioHours,
  cardUrl,
  VCARD_PATH,
  websiteDisplay,
} from "@/lib/business-card";
import { site } from "@/lib/site-data";
import { createPageMetadata, siteBaseUrl } from "@/lib/site-metadata";
import "@/styles/card.css";
import "@/styles/card-scene.css";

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
  const [emailUser, emailDomain] = site.email.split("@");
  // "Novaro" + "Solution": the second word takes the site's gradient, as on the homepage.
  const [nameFirst, ...nameWords] = site.name.split(" ");
  const nameRest = nameWords.join(" ");

  const front = (
    <>
      <div className="bcard3d-surface" />
      <div className="bcard3d-glare" />
      <div className="bcard3d-row bcard3d-top">
        {/* Plain img keeps the transparent logo crisp. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="bcard3d-logo" src={site.brandIcon} alt="" width={26} height={34} decoding="async" />
        <Nfc className="bcard3d-nfc" aria-hidden size={20} />
      </div>
      <div className="bcard3d-id">
        <p className="bcard3d-eyebrow">Digital business card</p>
        <h1 id="bcard-name">
          {nameFirst} <span className="bcard3d-grad">{nameRest}</span>
        </h1>
        <p className="bcard3d-tagline">{site.tagline}</p>
      </div>
      <div className="bcard3d-row bcard3d-meta">
        <span>{websiteDisplay()}</span>
        <span>{site.geo.addressLocality}, India</span>
      </div>
    </>
  );

  const back = (
    <>
      <div className="bcard3d-surface bcard3d-surface--back" />
      <div className="bcard3d-glare" />
      <div className="bcard3d-backbody">
        <div className="bcard-qr" role="img" aria-label={`QR code that opens ${cardDisplayUrl()}`}>
          <div className="bcard-qr-code" dangerouslySetInnerHTML={{ __html: qr }} />
          <span className="bcard-qr-logo" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={site.brandMark} alt="" width={26} height={34} decoding="async" />
          </span>
        </div>
        <div className="bcard3d-backtext">
          <p className="bcard3d-backtitle">Scan to open this card</p>
          <p className="bcard3d-backurl">
            {websiteDisplay()}
            <wbr />
            {CARD_PATH}
          </p>
          <p className="bcard3d-backnote">Point any phone camera at the code.</p>
        </div>
      </div>
    </>
  );

  return (
    <main className="bcard-page" data-cta-location="card">
      <CardScene />
      <div className="bcard-wrap">
        <Card3D id="bcard-3d" front={front} back={back} />

        <CardPanel labelledBy="bcard-name">
          <p className="bcard-lede">
            Custom software, AI systems and digital marketing for companies in India and worldwide.
          </p>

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

          <p className="bcard-eyebrow">Contact details</p>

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
              <CopyButton value={site.phone} label="phone number" />
            </li>
            <li>
              <a href={cardLinks.email}>
                <span className="bcard-detail-icon">
                  <Mail aria-hidden size={18} />
                </span>
                <span>
                  <small>Email</small>
                  {emailUser}@<wbr />
                  {emailDomain}
                </span>
              </a>
              <CopyButton value={site.email} label="email address" />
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
              <CopyButton value={`${street}, ${town}`} label="address" />
            </li>
            <li>
              <div>
                <span className="bcard-detail-icon">
                  <Clock aria-hidden size={18} />
                </span>
                <span>
                  <small>Hours</small>
                  {site.businessHours}
                  <OpenStatus hours={studioHours()} />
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
            <p className="bcard-eyebrow bcard-eyebrow--center">QR code &amp; link</p>
            <h2 id="bcard-share-title">Share this card</h2>
            <p className="bcard-share-hint">
              Show the QR code on the back of the card, or send the link{" "}
              <strong>{cardDisplayUrl()}</strong>
            </p>
            <CardShareButtons
              url={url}
              cardId="bcard-3d"
              title={`${site.name} digital business card`}
              text={`${site.name}: ${site.tagline}. Save our contact details:`}
            />
          </section>

          <footer className="bcard-foot">
            <Link href="/">Visit the {site.name} website</Link>
          </footer>
        </CardPanel>
      </div>
      <CardCursor />
    </main>
  );
}
