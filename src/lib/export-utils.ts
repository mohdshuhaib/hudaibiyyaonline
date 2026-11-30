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

export function exportMembersToPdf(members: Member[]) {
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageW = 297;
  const pageH = 210;
  const marginX = 12;
  const marginTop = 12;
  const marginBottom = 14;
  const contentW = pageW - marginX * 2; // 273mm

  const columns = [
    { header: "#", width: 9 },
    { header: "Member ID / Status", width: 25 },
    { header: "Name & Family", width: 42 },
    { header: "Contact & Email", width: 35 },
    { header: "Nominee & Varis", width: 40 },
    { header: "Education & Job", width: 34 },
    { header: "Address & Residence", width: 52 },
    { header: "Shaikhuna & Fee", width: 36 },
  ];

  const generatedDate = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const drawPageChrome = (isFirstPage: boolean) => {
    // Outer page border
    pdf.setDrawColor(203, 213, 225);
    pdf.setLineWidth(0.35);
    pdf.rect(marginX - 2, marginTop - 2, contentW + 4, pageH - marginTop - marginBottom + 4);

    if (isFirstPage) {
      // Institutional Header Banner
      pdf.setFillColor(15, 41, 107);
      pdf.rect(marginX, marginTop, contentW, 18, "F");

      pdf.setTextColor(255, 255, 255);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(13);
      pdf.text(
        "HUDAIBIYYA ISLAMIC CHARITABLE TRUST",
        marginX + 4,
        marginTop + 7.5
      );

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.5);
      pdf.setTextColor(219, 234, 254);
      pdf.text(
        "Official Members Directory Report",
        marginX + 4,
        marginTop + 13.5
      );

      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(8.5);
      pdf.text(
        `Generated: ${generatedDate}  |  Total Records: ${members.length}`,
        marginX + contentW - 4,
        marginTop + 10.5,
        { align: "right" }
      );
      return marginTop + 21;
    }

    return marginTop + 2;
  };

  const drawTableHeader = (y: number) => {
    const headerH = 8.5;
    pdf.setFillColor(23, 62, 138);
    pdf.setDrawColor(15, 41, 107);
    pdf.setLineWidth(0.25);
    pdf.rect(marginX, y, contentW, headerH, "FD");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7.5);
    pdf.setTextColor(255, 255, 255);

    let x = marginX;
    columns.forEach((col, i) => {
      if (i > 0) {
        pdf.line(x, y, x, y + headerH);
      }
      pdf.text(col.header, x + 2, y + 5.5);
      x += col.width;
    });

    return y + headerH;
  };

  let curY = drawPageChrome(true);
  curY = drawTableHeader(curY);

  const lineH = 3.6;
  const cellPadY = 2.2;
  const cellPadX = 1.8;

  members.forEach((m, index) => {
    const familyLines = [
      m.full_name,
      `S/o ${m.fathers_name}`,
      `DOB: ${m.dob}${m.blood_group ? ` | ${m.blood_group}` : ""}`,
      m.marital_status
        ? `Status: ${m.marital_status}${
            m.wife_name ? ` (Wife: ${m.wife_name})` : ""
          }`
        : "",
      m.children_count && m.children_count > 0
        ? `Children (${m.children_count}): ${formatChildren(m)}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const contactLines = [
      `Ph: ${m.phone}`,
      `WA: ${m.whatsapp}`,
      m.email ? `Email: ${m.email}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const nomineeVarisLines = [
      m.nominee_name
        ? `Nominee: ${m.nominee_name}${
            m.nominee_relation ? ` (${m.nominee_relation})` : ""
          }`
        : "Nominee: —",
      m.nominee_phone ? `Ph: ${m.nominee_phone}` : "",
      m.varis_count && m.varis_count > 0
        ? `Varis (${m.varis_count}): ${formatVaris(m)}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const eduLines = [
      m.islamic_qualification?.length
        ? `Islamic: ${m.islamic_qualification.join(", ")}`
        : "",
      `Gen: ${m.general_education}`,
      `Job: ${m.profession}`,
    ]
      .filter(Boolean)
      .join("\n");

    const addressLines = [
      `Perm: ${formatPermanentAddress(m)}`,
      m.house_status ? `House: ${m.house_status}` : "",
      `Residing: ${
        m.residence_type === "Naatil" ? "In India" : "Abroad"
      } (${m.current_region})`,
      `Curr: ${m.current_address}`,
    ]
      .filter(Boolean)
      .join("\n");

    const shaikhunaLines = [
      m.shaikhuna_connection ? `${m.shaikhuna_connection}` : "Connection: —",
      m.study_from_year || m.study_to_year
        ? `Period: ${m.study_from_year ?? ""} - ${m.study_to_year ?? ""}`
        : "",
      m.shaikhuna_lineage ? `Lineage: ${m.shaikhuna_lineage}` : "",
      `Maasavari: Rs.${m.subscription_amount}`,
      `Valid: ${m.validity_date}`,
    ]
      .filter(Boolean)
      .join("\n");

    const rawCells = [
      String(index + 1),
      `${m.membership_id ?? "Pending"}\n[${m.status.toUpperCase()}]`,
      familyLines,
      contactLines,
      nomineeVarisLines,
      eduLines,
      addressLines,
      shaikhunaLines,
    ];

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);

    const wrappedCells = rawCells.map((text, colIdx) =>
      pdf.splitTextToSize(text, columns[colIdx].width - cellPadX * 2) as string[]
    );

    const maxLines = Math.max(...wrappedCells.map((lines) => lines.length), 1);
    const rowH = maxLines * lineH + cellPadY * 2;

    if (curY + rowH > pageH - marginBottom - 4) {
      pdf.addPage("a4", "landscape");
      curY = drawPageChrome(false);
      curY = drawTableHeader(curY);
    }

    // Alternating row fill + borders
    if (index % 2 === 1) {
      pdf.setFillColor(248, 250, 252);
    } else {
      pdf.setFillColor(255, 255, 255);
    }
    pdf.setDrawColor(203, 213, 225);
    pdf.setLineWidth(0.2);
    pdf.rect(marginX, curY, contentW, rowH, "FD");

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(15, 23, 42);

    let x = marginX;
    wrappedCells.forEach((lines, colIdx) => {
      if (colIdx > 0) {
        pdf.line(x, curY, x, curY + rowH);
      }
      lines.forEach((line, lineIdx) => {
        pdf.text(
          line,
          x + cellPadX,
          curY + cellPadY + 2.5 + lineIdx * lineH
        );
      });
      x += columns[colIdx].width;
    });

    curY += rowH;
  });

  // Add Page X of Y footer on all pages
  const totalPages = pdf.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    pdf.setPage(p);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.5);
    pdf.setTextColor(100, 116, 139);
    pdf.text(
      `Hudaibiyya Islamic Charitable Trust  •  Page ${p} of ${totalPages}`,
      pageW / 2,
      pageH - 7,
      { align: "center" }
    );
  }

  pdf.save(`hudaibiyya-members-${new Date().toISOString().slice(0, 10)}.pdf`);
}
