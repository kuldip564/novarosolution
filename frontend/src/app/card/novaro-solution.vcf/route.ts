import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { buildVCard } from "@/lib/business-card";

/** Built once at build time: the contact only changes when site-data.ts does. */
export const dynamic = "force-static";

/** The saved contact's photo: the logo on a square tile. */
async function loadPhoto(): Promise<string | null> {
  try {
    // A literal path, so the build traces this one file rather than the whole project.
    const file = await readFile(join(process.cwd(), "public/brand/novaro-contact-photo.jpg"));
    return file.toString("base64");
  } catch {
    return null;
  }
}

/**
 * "Save contact" on /card. Served inline so iPhone Safari opens the contact sheet straight away;
 * Android downloads the file and opens it in Contacts.
 */
export async function GET() {
  const vcard = buildVCard(await loadPhoto());
  return new Response(vcard, {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": 'inline; filename="novaro-solution.vcf"',
      "Cache-Control": "public, max-age=3600, must-revalidate",
    },
  });
}
