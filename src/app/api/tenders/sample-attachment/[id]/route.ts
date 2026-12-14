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

  // Add page 2 & page 3 so multi-page vertical scrolling is immediately testable
  for (const extraPage of [2, 3]) {
    const p = doc.addPage([595, 842]);
    p.drawRectangle({ x: 0, y: 780, width: 595, height: 62, color: rgb(0.12, 0.24, 0.45) });
    p.drawText(`${rfqCode} - PAGE ${extraPage} OF 3  |  ${company}`, {
      x: 40,
      y: 806,
      size: 12,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    const heading =
      extraPage === 2
        ? "Page 2 - Mechanical & Material Specifications"
        : "Page 3 - Quality Control, ITP & Delivery Terms";
    p.drawText(heading, { x: 40, y: 740, size: 13, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
    let py = 700;
    for (let i = 1; i <= 14; i++) {
      p.drawText(
        `${extraPage}.${i}  Specification clause sample line for multi-page PDF scroll verification.`,
        { x: 40, y: py, size: 10.5, font, color: rgb(0.22, 0.22, 0.22) }
      );
      py -= 28;
    }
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

function buildSampleDxf(rfqCode: string, company: string): string {
  const lines: string[] = [];
  const push = (...pairs: Array<string | number>) => {
    for (const p of pairs) lines.push(String(p));
  };
  const addLine = (layer: string, x1: number, y1: number, x2: number, y2: number) => {
    push(0, "LINE", 8, layer, 10, x1, 20, y1, 30, 0, 11, x2, 21, y2, 31, 0);
  };
  const addCircle = (layer: string, cx: number, cy: number, r: number) => {
    push(0, "CIRCLE", 8, layer, 10, cx, 20, cy, 30, 0, 40, r);
  };
  const addText = (layer: string, x: number, y: number, h: number, txt: string) => {
    push(0, "TEXT", 8, layer, 10, x, 20, y, 30, 0, 40, h, 1, txt);
  };

  push(0, "SECTION", 2, "TABLES", 0, "TABLE", 2, "LAYER", 70, 5);
  for (const [name, color] of [
    ["SHELL", 7],
    ["PACKING", 4],
    ["DISTRIBUTOR", 2],
    ["NOZZLES", 3],
    ["TEXT", 1],
  ] as const) {
    push(0, "LAYER", 2, name, 70, 0, 62, color, 6, "CONTINUOUS");
  }
  push(0, "ENDTAB", 0, "ENDSEC");

  push(0, "SECTION", 2, "ENTITIES");
  // Column C-201 Shell outline
  addLine("SHELL", 0, 0, 0, 260);
  addLine("SHELL", 100, 0, 100, 260);
  addLine("SHELL", 0, 0, 100, 0);
  addLine("SHELL", 0, 260, 100, 260);
  // Top & Bottom elliptical head approximations
  push(0, "ARC", 8, "SHELL", 10, 50, 20, 260, 30, 0, 40, 50, 50, 0, 51, 180);
  push(0, "ARC", 8, "SHELL", 10, 50, 20, 0, 30, 0, 40, 50, 50, 180, 51, 360);

  // Structured Packing Beds (Bed 1 & Bed 2)
  for (const [y0, y1] of [[45, 115], [150, 220]]) {
    addLine("PACKING", 4, y0, 96, y0);
    addLine("PACKING", 4, y1, 96, y1);
    for (let x = 4; x < 96; x += 12) {
      addLine("PACKING", x, y0, x + 12, y1);
      addLine("PACKING", x + 12, y0, x, y1);
    }
  }

  // Liquid Distributors & Support Grids
  for (const y of [42, 128, 147, 232]) {
    addLine("DISTRIBUTOR", 2, y, 98, y);
    addLine("DISTRIBUTOR", 2, y + 3, 98, y + 3);
  }
  for (let x = 14; x < 90; x += 14) {
    addCircle("DISTRIBUTOR", x, 136, 2.2);
    addCircle("DISTRIBUTOR", x, 240, 2.2);
  }

  // Nozzles (Feed, Reflux, Vapor Out, Bottoms)
  addLine("NOZZLES", -22, 132, 0, 132);
  addLine("NOZZLES", -22, 140, 0, 140);
  addLine("NOZZLES", 100, 236, 122, 236);
  addLine("NOZZLES", 100, 244, 122, 244);
  addLine("NOZZLES", 45, 310, 45, 326);
  addLine("NOZZLES", 55, 310, 55, 326);
  addLine("NOZZLES", 45, -50, 45, -66);
  addLine("NOZZLES", 55, -50, 55, -66);

  // Engineering Annotations
  addText("TEXT", 128, 238, 6, "N1: REFLUX IN (DN100)");
  addText("TEXT", 112, 184, 6, "BED 2: 250Y PACKING");
  addText("TEXT", -115, 135, 6, "N2: FEED IN (DN150)");
  addText("TEXT", 112, 78, 6, "BED 1: 250Y PACKING");
  addText("TEXT", 10, -78, 7, `${rfqCode} - COLUMN C-201 (${company})`);

  push(0, "ENDSEC", 0, "EOF");
  return lines.join("\n");
}


export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const hit = findAttachment(id);
  if (!hit) {
    return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
  }
  const { email, attachment } = hit;
  const paramsObj = new URL(req.url).searchParams;
  const isDownload = paramsObj.get("download") === "1";
  const isRaw = paramsObj.get("raw") === "1";

  if (attachment.type === "pdf") {
    const bytes = await buildSamplePdf(attachment.name, email.rfqCode, email.company);
    if (isRaw) {
      // Serve raw octet-stream for internal PDF.js canvas preview so IDM never intercepts it
      return new NextResponse(Buffer.from(bytes), {
        headers: {
          "Content-Type": "application/octet-stream",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "no-store",
        },
      });
    }
    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${isDownload ? "attachment" : "inline"}; filename="${attachment.name}"`,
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

  if (attachment.type === "dwg") {
    if (isDownload) {
      // Serve the original .dwg file on download (never the converted .dxf preview)
      return new NextResponse(
        `AC1032 - Sample original DWG placeholder for ${attachment.name} (${email.rfqCode})`,
        {
          headers: {
            "Content-Type": "application/acad",
            "Content-Disposition": `attachment; filename="${attachment.name}"`,
            "Cache-Control": "no-store",
          },
        }
      );
    }
    const dxf = buildSampleDxf(email.rfqCode, email.company);
    const dxfName = attachment.name.replace(/\.dwg$/i, ".dxf");
    return new NextResponse(dxf, {
      headers: {
        "Content-Type": "application/dxf; charset=utf-8",
        "Content-Disposition": `inline; filename="${dxfName}"`,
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
