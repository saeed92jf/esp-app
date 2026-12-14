import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { MOCK_MARKETING_EMAILS } from "@/modules/tenders/data/mock-marketing-emails";

export const runtime = "nodejs";

function findAttachment(id: string) {
  for (const email of MOCK_MARKETING_EMAILS) {
    const found = email.attachments.find((a) => a.id === id);
    if (found) return { email, attachment: found };
  }
  return null;
}

async function buildSamplePdf(title: string, rfqCode: string, company: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const font = await doc.embedFont(StandardFonts.Helvetica);

  page.drawRectangle({ x: 0, y: 760, width: 595, height: 82, color: rgb(0.08, 0.34, 0.68) });
  page.drawText("EUROSLOT PARS - QUOTATION INQUIRY DOCUMENT", {
    x: 40,
    y: 802,
    size: 14,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText(`${rfqCode}  |  ${company}`, {
    x: 40,
    y: 780,
    size: 10,
    font,
    color: rgb(0.88, 0.93, 1),
  });

  page.drawText(title, { x: 40, y: 720, size: 13, font: fontBold, color: rgb(0.1, 0.1, 0.1) });

  const lines = [
    "Scope of Supply Summary:",
    "  1. Structured Packing (SS 316L) - 42 m3",
    "  2. Liquid Distributor Assembly (Pipe-Trough Type) - 2 Sets",
    "  3. Support Grid & Hold-Down Plate (Heavy Duty) - 2 Sets",
    "  4. Installation Hardware & Spare Fasteners (5%)",
    "",
    "Technical Standards: ASME Sec VIII Div 1, API 660, NACE MR0175",
    "Design Pressure: 12.5 barg   |   Design Temperature: 185 C",
    "Corrosion Allowance: 1.5 mm  |   Material Cert: EN 10204 3.1",
    "",
    "Commercial Notes:",
    "  - Quotation validity: 60 days from submission deadline",
    "  - Delivery terms: Ex-Works / DDP Site",
    "  - Required documents: Technical Proposal, ITP, Schedule & Price Breakdown",
  ];
  let y = 684;
  for (const line of lines) {
    page.drawText(line, { x: 40, y, size: 10.5, font, color: rgb(0.18, 0.18, 0.18) });
    y -= 20;
  }

  return await doc.save();
}

function buildSampleXlsx(rfqCode: string, company: string): Buffer {
  const wb = XLSX.utils.book_new();
  const mtoRows = [
    ["Item", "Tag / Code", "Description", "Material", "Qty", "Unit", "Weight (kg)"],
    [1, "C201-PK-01", "Structured Packing Sheet 250Y", "SS 316L", 42, "m3", 6720],
    [2, "C201-LD-01", "Liquid Distributor (Trough Type)", "SS 316L", 2, "Set", 840],
    [3, "C201-SG-01", "Support Grid Heavy Duty", "SS 316L", 2, "Set", 610],
    [4, "C201-HD-01", "Hold-Down Grid", "SS 316L", 2, "Set", 290],
    [5, "C201-HW-01", "Spare Bolting & Clamps (5%)", "SS 316", 1, "Lot", 115],
  ];
  const ws1 = XLSX.utils.aoa_to_sheet(mtoRows);
  XLSX.utils.book_append_sheet(wb, ws1, "MTO List");

  const metaRows = [
    ["Field", "Value"],
    ["RFQ Reference", rfqCode],
    ["Client", company],
    ["Status", "Sample Preview"],
    ["Prepared By", "Marketing Department"],
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(metaRows);
  XLSX.utils.book_append_sheet(wb, ws2, "Summary");

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

async function buildSampleDocx(title: string, rfqCode: string, company: string): Promise<Buffer> {
  // Dynamically reuse jszip (dependency of mammoth) to produce a genuine valid .docx file
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();

  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
  );
  zip.folder("_rels")?.file(
    ".rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );
  zip.folder("word")?.file(
    "document.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:rPr><w:b/></w:rPr><w:t>${title} (${rfqCode})</w:t></w:r></w:p>
    <w:p><w:r><w:t>Client: ${company}</w:t></w:r></w:p>
    <w:p><w:r><w:t>1. Material Specification: AISI 347H Wedge-Wire Scallop Assembly per ASME Sec VIII Div 1.</w:t></w:r></w:p>
    <w:p><w:r><w:t>2. Quality Requirements: EN 10204 3.1 MTC, 100% PMI, Dye Penetrant Testing (PT).</w:t></w:r></w:p>
    <w:p><w:r><w:t>3. Delivery &amp; Packaging: Export wooden crates suitable for sea/land transport.</w:t></w:r></w:p>
    <w:p><w:r><w:t>4. Required Documentation: ITP, Welding Procedure (WPS/PQR), and GA Drawings.</w:t></w:r></w:p>
  </w:body>
</w:document>`
  );

  return (await zip.generateAsync({ type: "nodebuffer" })) as Buffer;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const hit = findAttachment(id);
  if (!hit) {
    return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
  }
  const { email, attachment } = hit;

  if (attachment.type === "pdf") {
    const bytes = await buildSamplePdf(attachment.name, email.rfqCode, email.company);
    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${attachment.name}"`,
        "Cache-Control": "no-store",
      },
    });
  }

  if (attachment.type === "xlsx") {
    const buf = buildSampleXlsx(email.rfqCode, email.company);
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `inline; filename="${attachment.name}"`,
        "Cache-Control": "no-store",
      },
    });
  }

  if (attachment.type === "docx") {
    const buf = await buildSampleDocx(attachment.name, email.rfqCode, email.company);
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `inline; filename="${attachment.name}"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return new NextResponse(
    `Sample placeholder for ${attachment.name} (${email.rfqCode})`,
    {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${attachment.name}"`,
      },
    }
  );
}
