import fs from "node:fs";
import QRCode from "qrcode";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { getStoreSettings } from "@/lib/queries";
import { isBlobUrl, resolveSafeUploadPath } from "@/lib/storage";
import { safeHttpUrl } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiAuth(req, { checkCsrf: false });
  if (!auth.ok) return auth.response;

  const settings = await getStoreSettings();
  const url = new URL(req.url);
  const format = url.searchParams.get("format") || "png";
  const overrideDomain = url.searchParams.get("domain");
  const baseDomain =
    safeHttpUrl(overrideDomain || settings.production_domain) || "http://localhost:3000";
  const targetUrl = `${baseDomain.replace(/\/+$/, "")}/medicines`;

  const qrPng = await QRCode.toBuffer(targetUrl, {
    type: "png",
    width: 900,
    margin: 2,
    errorCorrectionLevel: "H",
    color: { dark: "#0B2545", light: "#FFFFFF" },
  });

  if (format === "png") {
    return new NextResponse(new Uint8Array(qrPng), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": 'attachment; filename="good-health-medicine-stock-qr.png"',
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  if (format === "preview") {
    return new NextResponse(new Uint8Array(qrPng), {
      status: 200,
      headers: { "Content-Type": "image/png", "Cache-Control": "no-store" },
    });
  }

  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);

  const emerald = rgb(8 / 255, 127 / 255, 91 / 255);
  const navy = rgb(11 / 255, 37 / 255, 69 / 255);
  const mint = rgb(232 / 255, 245 / 255, 239 / 255);
  const gold = rgb(212 / 255, 169 / 255, 77 / 255);
  const slate = rgb(71 / 255, 85 / 255, 105 / 255);

  page.drawRectangle({
    x: 42,
    y: 42,
    width: width - 84,
    height: height - 84,
    color: rgb(1, 1, 1),
    borderColor: emerald,
    borderWidth: 3,
  });
  page.drawRectangle({
    x: 42,
    y: height - 210,
    width: width - 84,
    height: 168,
    color: navy,
  });
  page.drawRectangle({
    x: 42,
    y: height - 216,
    width: width - 84,
    height: 6,
    color: gold,
  });

  // Load logo from Vercel Blob or local disk
  let logoEmbedded = false;
  if (settings.logo_path) {
    try {
      let bytes: Buffer | null = null;
      let isPng = settings.logo_path.toLowerCase().includes(".png");
      if (isBlobUrl(settings.logo_path)) {
        const resp = await fetch(settings.logo_path);
        if (resp.ok) {
          const ct = resp.headers.get("content-type") || "";
          isPng = ct.includes("png") || isPng;
          bytes = Buffer.from(await resp.arrayBuffer());
        }
      } else if (settings.logo_path.startsWith("/api/files/branding/")) {
        const segs = settings.logo_path.slice("/api/files/".length).split("/");
        const logoFile = resolveSafeUploadPath(segs);
        if (logoFile) bytes = fs.readFileSync(logoFile);
      }

      if (bytes) {
        const img = isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
        const dim = img.scaleToFit(56, 56);
        page.drawRectangle({
          x: width / 2 - 34,
          y: height - 118,
          width: 68,
          height: 68,
          color: rgb(1, 1, 1),
        });
        page.drawImage(img, {
          x: width / 2 - dim.width / 2,
          y: height - 118 + (68 - dim.height) / 2,
          width: dim.width,
          height: dim.height,
        });
        logoEmbedded = true;
      }
    } catch {
      logoEmbedded = false;
    }
  }

  if (!logoEmbedded) {
    page.drawRectangle({
      x: width / 2 - 28,
      y: height - 112,
      width: 56,
      height: 56,
      color: emerald,
    });
    page.drawRectangle({
      x: width / 2 - 7,
      y: height - 102,
      width: 14,
      height: 36,
      color: rgb(1, 1, 1),
    });
    page.drawRectangle({
      x: width / 2 - 18,
      y: height - 91,
      width: 36,
      height: 14,
      color: rgb(1, 1, 1),
    });
  }

  const storeTitle = settings.store_name.toUpperCase();
  const titleWidth = fontBold.widthOfTextAtSize(storeTitle, 22);
  page.drawText(storeTitle, {
    x: (width - titleWidth) / 2,
    y: height - 150,
    size: 22,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  const subText = settings.operating_hours;
  const subWidth = fontRegular.widthOfTextAtSize(subText, 12);
  page.drawText(subText, {
    x: (width - subWidth) / 2,
    y: height - 176,
    size: 12,
    font: fontRegular,
    color: mint,
  });

  const cta = "Scan to Check Live Medicine Stock";
  const ctaWidth = fontBold.widthOfTextAtSize(cta, 20);
  page.drawText(cta, {
    x: (width - ctaWidth) / 2,
    y: height - 270,
    size: 20,
    font: fontBold,
    color: emerald,
  });

  const ctaDesc = "Search medicines by name, generic salt, or manufacturer";
  const ctaDescWidth = fontRegular.widthOfTextAtSize(ctaDesc, 12);
  page.drawText(ctaDesc, {
    x: (width - ctaDescWidth) / 2,
    y: height - 294,
    size: 12,
    font: fontRegular,
    color: slate,
  });

  const qrSize = 270;
  page.drawRectangle({
    x: (width - qrSize) / 2 - 20,
    y: height - 600,
    width: qrSize + 40,
    height: qrSize + 40,
    color: mint,
    borderColor: emerald,
    borderWidth: 1.5,
  });

  const qrImage = await doc.embedPng(qrPng);
  page.drawImage(qrImage, {
    x: (width - qrSize) / 2,
    y: height - 580,
    width: qrSize,
    height: qrSize,
  });

  const urlDisplay = targetUrl.length > 58 ? `${targetUrl.slice(0, 55)}...` : targetUrl;
  const urlWidth = fontBold.widthOfTextAtSize(urlDisplay, 11);
  page.drawText(urlDisplay, {
    x: (width - urlWidth) / 2,
    y: height - 636,
    size: 11,
    font: fontBold,
    color: navy,
  });

  page.drawRectangle({
    x: 68,
    y: 72,
    width: width - 136,
    height: 100,
    color: rgb(245 / 255, 247 / 255, 248 / 255),
    borderColor: rgb(203 / 255, 213 / 255, 225 / 255),
    borderWidth: 1,
  });

  const addr = `${settings.address_line1}, ${settings.city}, ${settings.state} ${settings.postal_code}`;
  const addrW = fontRegular.widthOfTextAtSize(addr, 10.5);
  page.drawText(addr, {
    x: (width - addrW) / 2,
    y: 140,
    size: 10.5,
    font: fontRegular,
    color: navy,
  });

  const contact = `Phone: ${settings.phone}  |  Email: ${settings.email}`;
  const contactW = fontBold.widthOfTextAtSize(contact, 10.5);
  page.drawText(contact, {
    x: (width - contactW) / 2,
    y: 116,
    size: 10.5,
    font: fontBold,
    color: emerald,
  });

  const disclaimer =
    "Availability may change. Please confirm stock and prescription requirements at the counter.";
  const discW = fontRegular.widthOfTextAtSize(disclaimer, 8.5);
  page.drawText(disclaimer, {
    x: (width - discW) / 2,
    y: 90,
    size: 8.5,
    font: fontRegular,
    color: slate,
  });

  const pdfBytes = await doc.save();
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="good-health-medicine-stock-qr-poster.pdf"',
      "X-Content-Type-Options": "nosniff",
    },
  });
}
