import { jsPDF } from "jspdf";
import * as XLSX from "xlsx";
import { formatPermanentAddress } from "@/lib/constants";
import type { Member } from "@/types/member";

function formatChildren(m: Member): string {
  if (!m.children_details || m.children_details.length === 0) return "";
  return m.children_details
    .map(
      (c, idx) =>
        `${c.relation}: ${c.name || `Child ${idx + 1}`}${c.dob ? ` (${c.dob})` : ""}`
    )
    .join("; ");
}

function formatVaris(m: Member): string {
  if (!m.varis_details || m.varis_details.length === 0) return "";
  return m.varis_details
    .map(
      (v, idx) =>
        `${v.name || `Varis ${idx + 1}`}${v.relation ? ` (${v.relation})` : ""}${
          v.qualification ? ` - ${v.qualification}` : ""
        }`
    )
    .join("; ");
}

export function exportMembersToExcel(members: Member[]) {
  const rows = members.map((m, index) => ({
    "Sl No": index + 1,
    "Membership ID": m.membership_id ?? "Pending",
    Status: m.status.toUpperCase(),
    "Full Name": m.full_name,
    "Father's Name": m.fathers_name,
    "Date of Birth": m.dob,
    "Blood Group": m.blood_group ?? "",
    "Marital Status": m.marital_status ?? "",
    "Wife Name": m.wife_name ?? "",
    "Children Count": m.children_count ?? 0,
    "Children Details": formatChildren(m),
    "Nominee Name": m.nominee_name ?? "",
    "Nominee Relation": m.nominee_relation ?? "",
    "Nominee Phone": m.nominee_phone ?? "",
    "Varis Count": m.varis_count ?? 0,
    "Varis Details": formatVaris(m),
    Phone: m.phone,
    WhatsApp: m.whatsapp,
    Email: m.email ?? "",
    "Islamic Qualification": (m.islamic_qualification ?? []).join(", "),
    "General Education": m.general_education,
    Profession: m.profession,
    "Home Name": m.house_name,
    "Correct Place": m.place_po,
    "Post Office": m.post_office ?? "",
    District: m.district,
    PIN: m.pincode,
    "Permanent Address": formatPermanentAddress(m),
    "House Status": m.house_status ?? "",
    "Residence Type": m.residence_type === "Naatil" ? "In India" : "Abroad",
    "Current Region": m.current_region,
    "Current Address": m.current_address,
    "Connection with Shaikhuna": m.shaikhuna_connection ?? "",
    "Study Period":
      m.study_from_year || m.study_to_year
        ? `${m.study_from_year ?? ""} - ${m.study_to_year ?? ""}`
        : "",
    "Shishya Parambara Details": m.shaikhuna_lineage ?? "",
    "Subscription Type": m.subscription_type,
    "Maasavari Amount (INR)": m.subscription_amount,
    "Validity Date": m.validity_date,
    "Photo URL": m.photo_url ?? "",
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);

  // Set balanced column widths for clean readability in Excel
  worksheet["!cols"] = [
    { wch: 6 },
    { wch: 14 },
    { wch: 11 },
    { wch: 24 },
    { wch: 22 },
    { wch: 12 },
    { wch: 10 },
    { wch: 13 },
    { wch: 20 },
    { wch: 12 },
    { wch: 36 },
    { wch: 20 },
    { wch: 15 },
    { wch: 16 },
    { wch: 10 },
    { wch: 36 },
    { wch: 16 },
    { wch: 16 },
    { wch: 24 },
    { wch: 28 },
    { wch: 20 },
    { wch: 22 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 10 },
    { wch: 42 },
    { wch: 18 },
    { wch: 12 },
    { wch: 16 },
    { wch: 36 },
    { wch: 28 },
    { wch: 14 },
    { wch: 36 },
    { wch: 14 },
    { wch: 16 },
    { wch: 12 },
    { wch: 36 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Members");
  XLSX.writeFile(
    workbook,
    `hudaibiyya-members-${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split("\n");
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = `${current} ${words[i]}`;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

/**
 * Renders a structured, bordered A4 Portrait PDF directory using the browser's
 * native Canvas text engine so Malayalam (Noto Sans Malayalam) + English render
 * accurately without garbled characters or clipped columns.
 */
export async function exportMembersToPdf(members: Member[]) {
  if (typeof document !== "undefined" && document.fonts) {
    await document.fonts.ready;
  }

  // A4 Portrait at ~192 DPI (crisp text, fast generation)
  const canvasW = 1588; // 210mm * 7.56
  const canvasH = 2246; // 297mm * 7.56
  const marginX = 72;
  const marginTop = 72;
  const marginBottom = 86;
  const contentW = canvasW - marginX * 2;
  const fontStack = `"Noto Sans Malayalam", "Inter", Arial, sans-serif`;

  const generatedDate = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const pages: HTMLCanvasElement[] = [];

  const createPageCanvas = (isFirstPage: boolean) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Outer page border
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      marginX - 16,
      marginTop - 16,
      contentW + 32,
      canvasH - marginTop - marginBottom + 32
    );

    let y = marginTop;

    if (isFirstPage) {
      // Institutional Header Banner
      ctx.fillStyle = "#0f296b";
      ctx.fillRect(marginX, y, contentW, 110);

      ctx.fillStyle = "#ffffff";
      ctx.font = `700 30px ${fontStack}`;
      ctx.fillText("Hudaibiyya Islamic Charitable Trust", marginX + 24, y + 42);

      ctx.fillStyle = "#bfdbfe";
      ctx.font = `600 21px ${fontStack}`;
      ctx.fillText(
        "ഹുദൈബിയ്യ ഇസ്ലാമിക് ചാരിറ്റബിൾ ട്രസ്റ്റ് • Official Members Directory",
        marginX + 24,
        y + 78
      );

      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "right";
      ctx.font = `600 18px ${fontStack}`;
      ctx.fillText(
        `Generated: ${generatedDate}  |  Total: ${members.length}`,
        marginX + contentW - 24,
        y + 62
      );
      ctx.textAlign = "left";
      y += 132;
    }

    return { canvas, ctx, startY: y };
  };

  let page = createPageCanvas(true);
  pages.push(page.canvas);
  let curY = page.startY;

  const colW = contentW / 2;
  const labelW = 185;
  const padX = 16;
  const lineH = 26;

  members.forEach((m, index) => {
    const leftFields: [string, string][] = [
      ["DOB / Blood", `${m.dob}${m.blood_group ? `  |  ${m.blood_group}` : ""}`],
      [
        "Marital Status",
        `${m.marital_status || "—"}${m.wife_name ? `  |  Wife: ${m.wife_name}` : ""}`,
      ],
      ...(m.children_count && m.children_count > 0
        ? ([["Children", `${m.children_count} — ${formatChildren(m)}`]] as [
            string,
            string,
          ][])
        : []),
      ["Phone / WA", `${m.phone}  |  WA: ${m.whatsapp}`],
      ...(m.email ? ([["Email", m.email]] as [string, string][]) : []),
      ["Nominee", m.nominee_name ? `${m.nominee_name}${m.nominee_relation ? ` (${m.nominee_relation})` : ""}${m.nominee_phone ? ` • ${m.nominee_phone}` : ""}` : "—"],
      ...(m.varis_count && m.varis_count > 0
        ? ([["Varis", `${m.varis_count} — ${formatVaris(m)}`]] as [
            string,
            string,
          ][])
        : []),
    ];

    const rightFields: [string, string][] = [
      [
        "Islamic Qual.",
        m.islamic_qualification?.length
          ? m.islamic_qualification.join(", ")
          : "—",
      ],
      ["General / Job", `${m.general_education}  |  ${m.profession}`],
      [
        "Permanent Addr.",
        `${formatPermanentAddress(m)}${
          m.house_status ? ` (${m.house_status})` : ""
        }`,
      ],
      [
        "Residing",
        `${m.residence_type === "Naatil" ? "In India" : "Abroad"} • ${
          m.current_region
        }`,
      ],
      ["Current Addr.", m.current_address],
      [
        "Shaikhuna",
        `${m.shaikhuna_connection || "—"}${
          m.study_from_year || m.study_to_year
            ? ` (${m.study_from_year ?? ""}–${m.study_to_year ?? ""})`
            : ""
        }${m.shaikhuna_lineage ? ` — ${m.shaikhuna_lineage}` : ""}`,
      ],
      ["Maasavari", `₹${m.subscription_amount}  |  Valid: ${m.validity_date}`],
    ];

    // Measure wrapped height for both columns
    page.ctx.font = `500 18px ${fontStack}`;
    const measureCol = (fields: [string, string][]) => {
      let h = 16;
      const measured = fields.map(([lbl, val]) => {
        const lines = wrapCanvasText(page.ctx, val || "—", colW - labelW - padX * 2);
        const rowH = Math.max(lines.length, 1) * lineH + 6;
        h += rowH;
        return { lbl, lines, rowH };
      });
      return { h: h + 10, measured };
    };

    const leftMeasured = measureCol(leftFields);
    const rightMeasured = measureCol(rightFields);
    const headerBarH = 48;
    const blockH = headerBarH + Math.max(leftMeasured.h, rightMeasured.h);

    if (curY + blockH > canvasH - marginBottom) {
      page = createPageCanvas(false);
      pages.push(page.canvas);
      curY = page.startY;
    }

    const { ctx } = page;

    // Member card outer border
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.5;
    ctx.fillRect(marginX, curY, contentW, blockH);
    ctx.strokeRect(marginX, curY, contentW, blockH);

    // Member header strip
    ctx.fillStyle = "#eff6ff";
    ctx.fillRect(marginX, curY, contentW, headerBarH);
    ctx.strokeStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(marginX, curY + headerBarH);
    ctx.lineTo(marginX + contentW, curY + headerBarH);
    ctx.stroke();

    ctx.fillStyle = "#0f296b";
    ctx.font = `700 20px ${fontStack}`;
    ctx.fillText(
      `#${index + 1}   ${m.membership_id ?? "PENDING"}   •   ${m.full_name}  (S/o ${m.fathers_name})`,
      marginX + padX,
      curY + 31
    );

    // Status pill on right of header
    ctx.textAlign = "right";
    ctx.fillStyle =
      m.status === "approved"
        ? "#047857"
        : m.status === "rejected"
        ? "#b91c1c"
        : "#b45309";
    ctx.font = `700 18px ${fontStack}`;
    ctx.fillText(m.status.toUpperCase(), marginX + contentW - padX, curY + 31);
    ctx.textAlign = "left";

    // Vertical divider between left & right columns
    ctx.strokeStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.moveTo(marginX + colW, curY + headerBarH);
    ctx.lineTo(marginX + colW, curY + blockH);
    ctx.stroke();

    const drawCol = (
      measured: { lbl: string; lines: string[]; rowH: number }[],
      startX: number
    ) => {
      let y = curY + headerBarH + 28;
      for (const row of measured) {
        ctx.fillStyle = "#475569";
        ctx.font = `700 17px ${fontStack}`;
        ctx.fillText(row.lbl, startX + padX, y);

        ctx.fillStyle = "#0f172a";
        ctx.font = `500 18px ${fontStack}`;
        row.lines.forEach((line, lIdx) => {
          ctx.fillText(line, startX + labelW, y + lIdx * lineH);
        });
        y += row.rowH;
      }
    };

    drawCol(leftMeasured.measured, marginX);
    drawCol(rightMeasured.measured, marginX + colW);

    curY += blockH + 18;
  });

  // Add Page X of Y footer and assemble jsPDF
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const totalPages = pages.length;
  pages.forEach((canvas, idx) => {
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#64748b";
    ctx.font = `600 17px ${fontStack}`;
    ctx.textAlign = "center";
    ctx.fillText(
      `Hudaibiyya Islamic Charitable Trust  •  Page ${idx + 1} of ${totalPages}`,
      canvasW / 2,
      canvasH - 32
    );

    if (idx > 0) pdf.addPage("a4", "portrait");
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 210, 297);
  });

  pdf.save(`hudaibiyya-members-${new Date().toISOString().slice(0, 10)}.pdf`);
}

function maskPhone(phone: string): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length <= 5) return digits || "—";
  const first3 = digits.slice(0, 3);
  const last2 = digits.slice(-2);
  return `${first3}${"*".repeat(digits.length - 5)}${last2}`;
}

function loadCorsImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = src;
  });
}

/**
 * Confidential PDF Export:
 * Shows ONLY Photo, Name & Father's Name, Masked Contact (first 3 & last 2 digits),
 * and Location (Permanent Address + Region).
 */
export async function exportConfidentialPdf(members: Member[]) {
  if (typeof document !== "undefined" && document.fonts) {
    await document.fonts.ready;
  }

  // Preload member photos in parallel (gracefully ignore any failed/missing images)
  const photoMap = new Map<string, HTMLImageElement>();
  await Promise.all(
    members.map(async (m) => {
      if (!m.photo_url) return;
      try {
        const img = await loadCorsImage(m.photo_url);
        photoMap.set(m.id, img);
      } catch {
        // Fallback placeholder will be drawn
      }
    })
  );

  const canvasW = 1588; // A4 Portrait @ ~192 DPI
  const canvasH = 2246;
  const marginX = 72;
  const marginTop = 72;
  const marginBottom = 86;
  const contentW = canvasW - marginX * 2; // 1444
  const fontStack = `"Noto Sans Malayalam", "Inter", Arial, sans-serif`;

  const generatedDate = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  // Column widths summing to contentW (1444)
  const cols = [
    { header: "#", width: 70 },
    { header: "Photo", width: 130 },
    { header: "Name & Father", width: 410 },
    { header: "Contact", width: 250 },
    { header: "Location", width: 584 },
  ];

  const pages: HTMLCanvasElement[] = [];

  const createPageCanvas = (isFirstPage: boolean) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Outer page border
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      marginX - 16,
      marginTop - 16,
      contentW + 32,
      canvasH - marginTop - marginBottom + 32
    );

    let y = marginTop;

    if (isFirstPage) {
      ctx.fillStyle = "#0f296b";
      ctx.fillRect(marginX, y, contentW, 110);

      ctx.fillStyle = "#ffffff";
      ctx.font = `700 30px ${fontStack}`;
      ctx.fillText("Hudaibiyya Islamic Charitable Trust", marginX + 24, y + 42);

      ctx.fillStyle = "#bfdbfe";
      ctx.font = `600 21px ${fontStack}`;
      ctx.fillText(
        "Confidential Members Directory",
        marginX + 24,
        y + 78
      );

      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "right";
      ctx.font = `600 18px ${fontStack}`;
      ctx.fillText(
        `Generated: ${generatedDate}  |  Total: ${members.length}`,
        marginX + contentW - 24,
        y + 62
      );
      ctx.textAlign = "left";
      y += 128;
    }

    // Table Header Row
    const headerH = 48;
    ctx.fillStyle = "#173e8a";
    ctx.fillRect(marginX, y, contentW, headerH);
    ctx.strokeStyle = "#0f296b";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(marginX, y, contentW, headerH);

    ctx.fillStyle = "#ffffff";
    ctx.font = `700 19px ${fontStack}`;
    let hx = marginX;
    cols.forEach((col, i) => {
      if (i > 0) {
        ctx.beginPath();
        ctx.moveTo(hx, y);
        ctx.lineTo(hx, y + headerH);
        ctx.stroke();
      }
      ctx.fillText(col.header, hx + 16, y + 31);
      hx += col.width;
    });

    return { canvas, ctx, startY: y + headerH };
  };

  let page = createPageCanvas(true);
  pages.push(page.canvas);
  let curY = page.startY;

  const lineH = 26;
  const padX = 16;
  const padY = 16;

  members.forEach((m, index) => {
    page.ctx.font = `600 19px ${fontStack}`;
    const nameLines = wrapCanvasText(
      page.ctx,
      m.full_name,
      cols[2].width - padX * 2
    );
    page.ctx.font = `500 17px ${fontStack}`;
    const fatherLines = wrapCanvasText(
      page.ctx,
      `S/o ${m.fathers_name}`,
      cols[2].width - padX * 2
    );

    const locationText = `${formatPermanentAddress(m)}\n${
      m.residence_type === "Naatil" ? "In India" : "Abroad"
    } • ${m.current_region}`;
    const locLines = wrapCanvasText(
      page.ctx,
      locationText,
      cols[4].width - padX * 2
    );

    const textHeight =
      Math.max(
        (nameLines.length + fatherLines.length) * lineH,
        locLines.length * lineH
      ) +
      padY * 2;
    const rowH = Math.max(114, textHeight);

    if (curY + rowH > canvasH - marginBottom) {
      page = createPageCanvas(false);
      pages.push(page.canvas);
      curY = page.startY;
    }

    const { ctx } = page;

    // Row fill & border
    ctx.fillStyle = index % 2 === 1 ? "#f8fafc" : "#ffffff";
    ctx.fillRect(marginX, curY, contentW, rowH);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(marginX, curY, contentW, rowH);

    // Column dividers
    let cx = marginX;
    cols.forEach((col, i) => {
      if (i > 0) {
        ctx.beginPath();
        ctx.moveTo(cx, curY);
        ctx.lineTo(cx, curY + rowH);
        ctx.stroke();
      }
      cx += col.width;
    });

    // Col 0: #
    ctx.fillStyle = "#334155";
    ctx.font = `600 18px ${fontStack}`;
    ctx.fillText(String(index + 1), marginX + padX, curY + rowH / 2 + 6);

    // Col 1: Photo (circular)
    const photoCenterX = marginX + cols[0].width + cols[1].width / 2;
    const photoCenterY = curY + rowH / 2;
    const photoRadius = 40;
    const img = photoMap.get(m.id);

    ctx.save();
    ctx.beginPath();
    ctx.arc(photoCenterX, photoCenterY, photoRadius, 0, Math.PI * 2);
    ctx.fillStyle = "#e2e8f0";
    ctx.fill();
    ctx.clip();

    if (img) {
      const scale = Math.max(
        (photoRadius * 2) / img.width,
        (photoRadius * 2) / img.height
      );
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(
        img,
        photoCenterX - dw / 2,
        photoCenterY - dh / 2,
        dw,
        dh
      );
    } else {
      ctx.fillStyle = "#64748b";
      ctx.font = `600 13px ${fontStack}`;
      ctx.textAlign = "center";
      ctx.fillText("NO PHOTO", photoCenterX, photoCenterY + 4);
      ctx.textAlign = "left";
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(photoCenterX, photoCenterY, photoRadius, 0, Math.PI * 2);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Col 2: Name & Father
    const col2X = marginX + cols[0].width + cols[1].width + padX;
    let ny = curY + padY + 20;
    ctx.fillStyle = "#0f172a";
    ctx.font = `700 19px ${fontStack}`;
    nameLines.forEach((line) => {
      ctx.fillText(line, col2X, ny);
      ny += lineH;
    });
    ctx.fillStyle = "#475569";
    ctx.font = `500 17px ${fontStack}`;
    fatherLines.forEach((line) => {
      ctx.fillText(line, col2X, ny);
      ny += lineH;
    });

    // Col 3: Masked Contact
    const col3X =
      marginX + cols[0].width + cols[1].width + cols[2].width + padX;
    ctx.fillStyle = "#0f172a";
    ctx.font = `600 18px ${fontStack}`;
    ctx.fillText(maskPhone(m.phone), col3X, curY + rowH / 2 + 6);

    // Col 4: Location
    const col4X =
      marginX +
      cols[0].width +
      cols[1].width +
      cols[2].width +
      cols[3].width +
      padX;
    let ly = curY + padY + 20;
    ctx.fillStyle = "#0f172a";
    ctx.font = `500 17px ${fontStack}`;
    locLines.forEach((line, lIdx) => {
      ctx.fillStyle = lIdx === locLines.length - 1 ? "#475569" : "#0f172a";
      ctx.fillText(line, col4X, ly);
      ly += lineH;
    });

    curY += rowH;
  });

  // Footer & PDF assembly
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const totalPages = pages.length;
  pages.forEach((canvas, idx) => {
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#64748b";
    ctx.font = `600 17px ${fontStack}`;
    ctx.textAlign = "center";
    ctx.fillText(
      `Hudaibiyya Islamic Charitable Trust (Confidential)  •  Page ${idx + 1} of ${totalPages}`,
      canvasW / 2,
      canvasH - 32
    );

    if (idx > 0) pdf.addPage("a4", "portrait");
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 210, 297);
  });

  pdf.save(
    `hudaibiyya-confidential-${new Date().toISOString().slice(0, 10)}.pdf`
  );
}
