import { formatCardAddress } from "@/lib/constants";
import type { Member } from "@/types/member";

const W = 2022; // 85.6mm @ 600 DPI (Maximum Print Clarity)
const H = 1276; // 54mm @ 600 DPI
const S = W / 514; // Scale factor from 514x324 design coordinates

function enableHighQualitySmoothing(ctx: CanvasRenderingContext2D) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
}

const staticImageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  if (src.startsWith("/")) {
    const cached = staticImageCache.get(src);
    if (cached) return cached;
  }

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => {
      if (src.startsWith("/")) {
        staticImageCache.delete(src);
      }
      reject(new Error(`Failed to load image: ${src}`));
    };
    img.src = src;
  });

  if (src.startsWith("/")) {
    staticImageCache.set(src, promise);
  }
  return promise;
}

function formatDobSlash(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return dateStr;
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

async function drawCardBackground(
  ctx: CanvasRenderingContext2D,
  src = "/card-bg.png"
) {
  ctx.fillStyle = "#f8f7f2";
  ctx.fillRect(0, 0, W, H);
  try {
    const bg = await loadImage(src);
    const scale = Math.max(W / bg.width, H / bg.height);
    const drawW = bg.width * scale;
    const drawH = bg.height * scale;
    const dx = (W - drawW) / 2;
    const dy = (H - drawH) / 2;
    ctx.drawImage(bg, dx, dy, drawW, drawH);
    if (src === "/card-bg2.png") {
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.globalAlpha = 0.65;
      ctx.drawImage(bg, dx, dy, drawW, drawH);
      ctx.restore();
    }
  } catch {
    // Fallback to light cream if background fails
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(/\s+/);
  let line = "";
  let curY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
  }
}

export async function renderCardFrontPng(
  member: Member,
  qrCanvas: HTMLCanvasElement | null
): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not initialize 2D canvas");
  enableHighQualitySmoothing(ctx);

  await drawCardBackground(ctx);

  // Top-right "■ MEMBERSHIP CARD"
  ctx.font = `800 ${14 * S}px Inter, Arial, sans-serif`;
  const titleText = "MEMBERSHIP CARD";
  const titleWidth = ctx.measureText(titleText).width;
  const rightEdge = W - 24 * S;
  ctx.fillStyle = "#064e2b";
  ctx.textBaseline = "middle";
  ctx.fillText(titleText, rightEdge - titleWidth, 25 * S);

  ctx.fillStyle = "#d49b27";
  ctx.fillRect(rightEdge - titleWidth - 15 * S, 21 * S, 8 * S, 8 * S);

  // Left Column: Large Photo (matching print shop visibility)
  const photoX = 20 * S;
  const photoY = 82 * S;
  const photoW = 132 * S;
  const photoH = 160 * S;

  ctx.save();
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 12 * S);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.clip();

  if (member.photo_url) {
    try {
      const img = await loadImage(member.photo_url);
      const scale = Math.max(photoW / img.width, photoH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      ctx.drawImage(
        img,
        photoX + (photoW - drawW) / 2,
        photoY + (photoH - drawH) / 2,
        drawW,
        drawH
      );
    } catch {
      ctx.fillStyle = "#064e2b";
      ctx.font = `700 ${10 * S}px Inter, Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("NO PHOTO", photoX + photoW / 2, photoY + photoH / 2);
      ctx.textAlign = "left";
    }
  } else {
    ctx.fillStyle = "#064e2b";
    ctx.font = `700 ${10 * S}px Inter, Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("NO PHOTO", photoX + photoW / 2, photoY + photoH / 2);
    ctx.textAlign = "left";
  }
  ctx.restore();

  // Photo gold border
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 12 * S);
  ctx.lineWidth = 2.5 * S;
  ctx.strokeStyle = "#d49b27";
  ctx.stroke();

  // ID Pill Badge
  const pillX = 20 * S;
  const pillY = 250 * S;
  const pillW = 132 * S;
  const pillH = 34 * S;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 6 * S);
  ctx.fillStyle = "#064e2b";
  ctx.fill();
  ctx.lineWidth = 1.5 * S;
  ctx.strokeStyle = "#d49b27";
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = `800 ${14 * S}px Inter, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `ID : ${member.membership_id ?? "HICT-000"}`,
    pillX + pillW / 2,
    pillY + pillH / 2
  );
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  // Right Column: Details (large, crisp print-readable font sizes matching MEMBERSHIP CARD)
  const labelX = 164 * S;
  const colonX = 266 * S;
  const valX = 276 * S;
  const maxValW = W - valX - 14 * S;
  let curY = 84 * S;
  const rowGap = 24 * S;

  const drawRow = (label: string, value: string, isBold = false) => {
    ctx.fillStyle = "#064e2b";
    ctx.font = `700 ${13 * S}px Inter, Arial, sans-serif`;
    ctx.fillText(label, labelX, curY);
    ctx.fillText(":", colonX, curY);
    ctx.fillStyle = "#0f172a";
    ctx.font = `${isBold ? 800 : 600} ${isBold ? 14 * S : 13.5 * S}px Inter, Arial, sans-serif`;
    ctx.fillText(value, valX, curY, maxValW);
    curY += rowGap;
  };

  drawRow("NAME", member.full_name.toUpperCase(), true);
  drawRow("DOB", formatDobSlash(member.dob));
  drawRow("CONTACT", member.phone);
  drawRow("BLOOD GROUP", member.blood_group || "—");

  // Address (wrapped)
  ctx.fillStyle = "#064e2b";
  ctx.font = `700 ${13 * S}px Inter, Arial, sans-serif`;
  ctx.fillText("ADDRESS", labelX, curY);
  ctx.fillText(":", colonX, curY);
  ctx.fillStyle = "#0f172a";
  ctx.font = `600 ${12 * S}px Inter, Arial, sans-serif`;
  wrapText(
    ctx,
    formatCardAddress(member).toUpperCase(),
    valX,
    curY,
    maxValW,
    14.5 * S
  );

  // Bottom-right QR Code (enlarged for effortless scanning)
  const qrBoxSize = 84 * S;
  const qrBoxX = W - 14 * S - qrBoxSize;
  const qrBoxY = H - 10 * S - qrBoxSize;

  if (qrCanvas) {
    drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 6 * S);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 1 * S;
    ctx.strokeStyle = "#cbd5e1";
    ctx.stroke();
    const pad = 4 * S;
    ctx.drawImage(
      qrCanvas,
      qrBoxX + pad,
      qrBoxY + pad,
      qrBoxSize - pad * 2,
      qrBoxSize - pad * 2
    );
  }

  // High-quality 600 DPI JPEG keeps batch PDFs (~250+ cards) well under JS string limits
  return canvas.toDataURL("image/jpeg", 0.94);
}

export async function renderCardBackPng(): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not initialize 2D canvas");
  enableHighQualitySmoothing(ctx);

  await drawCardBackground(ctx, "/card-bg2.png");

  const cx = W / 2;

  // 1. Trust Logo (/logo.png) - larger & centered
  try {
    const logo = await loadImage("/logo.png");
    const logoBox = 102 * S;
    const cy = 93 * S;
    const scale = Math.min(logoBox / logo.width, logoBox / logo.height);
    const drawW = logo.width * scale;
    const drawH = logo.height * scale;
    ctx.drawImage(logo, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
  } catch {
    // Ignore if logo fails to load
  }

  // 2. Main Heading: JAMIA HUDAIBIYA (bold & big, ALL CAPS, single Y)
  const mainTitle = "JAMIA HUDAIBIYA";
  ctx.fillStyle = "#043b20";
  ctx.font = `900 ${22 * S}px Inter, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(mainTitle, cx, 158 * S);
  const mainTitleWidth = ctx.measureText(mainTitle).width;

  // 3. Subheading: ISLAMIC CHARITABLE TRUST (tightly underneath, matched exact width)
  const subTitle = "ISLAMIC CHARITABLE TRUST";
  ctx.font = `800 ${11.2 * S}px Inter, Arial, sans-serif`;
  const subRawWidth = ctx.measureText(subTitle).width;
  const extraSpacePerChar =
    subTitle.length > 1
      ? Math.max(0, (mainTitleWidth - subRawWidth) / (subTitle.length - 1))
      : 0;

  let curX = cx - mainTitleWidth / 2;
  ctx.textAlign = "left";
  for (let i = 0; i < subTitle.length; i++) {
    const ch = subTitle[i];
    ctx.fillText(ch, curX, 175 * S);
    curX += ctx.measureText(ch).width + extraSpacePerChar;
  }

  // 4. Left Sign (Gen. Secretary) & Right Sign (Chairman) - enlarged & moved higher
  try {
    const sign1 = await loadImage("/sign1.png");
    const signW = 146 * S;
    const signH = 60 * S;
    const signX = 18 * S;
    const signY = H - 134 * S;
    const scale = Math.min(signW / sign1.width, signH / sign1.height);
    const drawW = sign1.width * scale;
    const drawH = sign1.height * scale;
    ctx.drawImage(
      sign1,
      signX + (signW - drawW) / 2,
      signY + (signH - drawH) / 2,
      drawW,
      drawH
    );

    ctx.fillStyle = "#0f172a";
    ctx.font = `800 ${14 * S}px Inter, Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("Gen. Secretary", signX + signW / 2, H - 64 * S);
  } catch {
    // Ignore if sign fails
  }

  // 5. Center Seal (/seal.png) - large above the raised bottom notice message
  try {
    const seal = await loadImage("/seal.png");
    const sealSize = 82 * S;
    const sealX = cx - sealSize / 2;
    const sealY = H - 114 * S;
    const scale = Math.min(sealSize / seal.width, sealSize / seal.height);
    const drawW = seal.width * scale;
    const drawH = seal.height * scale;
    ctx.drawImage(
      seal,
      sealX + (sealSize - drawW) / 2,
      sealY + (sealSize - drawH) / 2,
      drawW,
      drawH
    );
  } catch {
    // Ignore if seal fails
  }

  try {
    const sign2 = await loadImage("/sign2.png");
    const signW = 146 * S;
    const signH = 60 * S;
    const signX = W - 18 * S - signW;
    const signY = H - 134 * S;
    const scale = Math.min(signW / sign2.width, signH / sign2.height);
    const drawW = sign2.width * scale;
    const drawH = sign2.height * scale;
    ctx.drawImage(
      sign2,
      signX + (signW - drawW) / 2,
      signY + (signH - drawH) / 2,
      drawW,
      drawH
    );

    ctx.fillStyle = "#0f172a";
    ctx.font = `800 ${14 * S}px Inter, Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("Chairman", signX + signW / 2, H - 64 * S);
  } catch {
    // Ignore if sign2 fails
  }

  // 6. Bottom Notice Message (moved slightly higher)
  ctx.fillStyle = "#043b20";
  ctx.font = `700 ${11.5 * S}px Inter, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(
    "This identity card is required for all matters related to Hudaibiya.",
    cx,
    H - 22 * S
  );

  // High-quality 600 DPI JPEG keeps batch PDFs (~250+ cards) well under JS string limits
  return canvas.toDataURL("image/jpeg", 0.94);
}
