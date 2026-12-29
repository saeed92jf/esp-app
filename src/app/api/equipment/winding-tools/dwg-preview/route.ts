import { execFile } from "child_process";
import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { promisify } from "util";
import { NextRequest, NextResponse } from "next/server";

const execFileAsync = promisify(execFile);

export const dynamic = "force-dynamic";

const DWG_VERSIONS: Record<string, string> = {
  AC1012: "AutoCAD R13",
  AC1014: "AutoCAD R14",
  AC1015: "AutoCAD 2000",
  AC1018: "AutoCAD 2004",
  AC1021: "AutoCAD 2007",
  AC1024: "AutoCAD 2010",
  AC1027: "AutoCAD 2013",
  AC1032: "AutoCAD 2018+",
};

const RENDER_PY = [
  "import sys, matplotlib",
  "matplotlib.use('Agg')",
  "import matplotlib.pyplot as plt",
  "from ezdxf import recover",
  "from ezdxf.addons.drawing import RenderContext, Frontend",
  "from ezdxf.addons.drawing.matplotlib import MatplotlibBackend",
  "from ezdxf.addons.drawing.config import Configuration, BackgroundPolicy",
  "dxf_path, out_path, theme = sys.argv[1], sys.argv[2], sys.argv[3]",
  "doc, _ = recover.readfile(dxf_path)",
  "msp = doc.modelspace()",
  "fig = plt.figure(figsize=(10, 7.5), dpi=180)",
  "ax = fig.add_axes([0, 0, 1, 1])",
  "ctx = RenderContext(doc)",
  "is_dark = (theme != 'light')",
  "bg_policy = BackgroundPolicy.BLACK if is_dark else BackgroundPolicy.WHITE",
  "face = '#05080f' if is_dark else '#ffffff'",
  "cfg = Configuration.defaults().with_changes(background_policy=bg_policy)",
  "out = MatplotlibBackend(ax)",
  "Frontend(ctx, out, config=cfg).draw_layout(msp, finalize=True)",
  "fig.savefig(out_path, format='svg', bbox_inches='tight', pad_inches=0.12, facecolor=face)",
  "plt.close(fig)",
].join("\n");

function resolveUploadsDir(): string {
  const candidates = [
    process.env.ESP_UPLOADS_DIR,
    "/data/uploads",
    "D:\\ESP_DATA\\live\\uploads",
    "\\\\S-jalilipc\\ESP_DATA\\live\\uploads",
  ].filter(Boolean) as string[];

  for (const dir of candidates) {
    try {
      if (fs.existsSync(dir)) return dir;
    } catch {}
  }

  return (
    process.env.ESP_UPLOADS_DIR ||
    (process.platform === "win32" ? "D:\\ESP_DATA\\live\\uploads" : "/data/uploads")
  );
}

function resolveDwg2DxfBinary(): string | null {
  const candidates = [
    process.env.DWG2DXF_BIN,
    "C:\\Tools\\libredwg\\dwg2dxf.exe",
    "/usr/local/bin/dwg2dxf",
    "/usr/bin/dwg2dxf",
    "dwg2dxf",
  ].filter(Boolean) as string[];

  for (const bin of candidates) {
    if (bin === "dwg2dxf") return bin;
    try {
      if (fs.existsSync(bin)) return bin;
    } catch {}
  }
  return null;
}

function getCacheKey(targetPath: string): string {
  const stat = fs.statSync(targetPath);
  return crypto
    .createHash("sha1")
    .update(`${targetPath}|${stat.size}|${stat.mtimeMs}`)
    .digest("hex")
    .slice(0, 16);
}

async function convertDwgToDxf(targetPath: string): Promise<{ dxfPath: string; dxfText: string }> {
  // 1. Prefer pre-converted official ODA File Converter DXF next to the DWG folder (0ms, highest fidelity)
  const stem = path.basename(targetPath, path.extname(targetPath));
  const parentDir = path.dirname(targetPath);
  const odaCandidates = [
    path.join(parentDir, `${stem}.dxf`),
    path.join(path.dirname(parentDir), "dxf", `${stem}.dxf`),
  ];
  for (const cand of odaCandidates) {
    try {
      if (fs.existsSync(cand) && fs.statSync(cand).size > 0) {
        return { dxfPath: cand, dxfText: fs.readFileSync(cand, "utf-8") };
      }
    } catch {}
  }

  // 2. Fall back to cached LibreDWG `dwg2dxf`
  const bin = resolveDwg2DxfBinary();
  if (!bin) throw new Error("dwg2dxf binary not found");

  const hash = getCacheKey(targetPath);
  const cacheDir = path.join(os.tmpdir(), "esp-dwg-dxf-cache");
  fs.mkdirSync(cacheDir, { recursive: true });
  const cacheFile = path.join(cacheDir, `${hash}.dxf`);

  if (!fs.existsSync(cacheFile) || fs.statSync(cacheFile).size === 0) {
    try {
      await execFileAsync(bin, ["-y", "-o", cacheFile, targetPath], {
        timeout: 25000,
        maxBuffer: 10 * 1024 * 1024,
        windowsHide: true,
      });
    } catch (err) {
      if (!fs.existsSync(cacheFile) || fs.statSync(cacheFile).size === 0) {
        throw err;
      }
    }
  }

  return { dxfPath: cacheFile, dxfText: fs.readFileSync(cacheFile, "utf-8") };
}

const RENDER_PDF_PY = [
  "import sys, matplotlib",
  "matplotlib.use('Agg')",
  "import matplotlib.pyplot as plt",
  "from ezdxf import recover",
  "from ezdxf.addons.drawing import RenderContext, Frontend",
  "from ezdxf.addons.drawing.matplotlib import MatplotlibBackend",
  "from ezdxf.addons.drawing.config import Configuration, BackgroundPolicy",
  "dxf_path, out_path, theme = sys.argv[1], sys.argv[2], sys.argv[3]",
  "doc, _ = recover.readfile(dxf_path)",
  "msp = doc.modelspace()",
  "fig = plt.figure(figsize=(11.69, 8.27), dpi=150)",
  "ax = fig.add_axes([0, 0, 1, 1])",
  "ctx = RenderContext(doc)",
  "is_dark = (theme != 'light')",
  "bg_policy = BackgroundPolicy.BLACK if is_dark else BackgroundPolicy.WHITE",
  "face = '#05080f' if is_dark else '#ffffff'",
  "cfg = Configuration.defaults().with_changes(background_policy=bg_policy)",
  "out = MatplotlibBackend(ax)",
  "Frontend(ctx, out, config=cfg).draw_layout(msp, finalize=True)",
  "fig.savefig(out_path, format='pdf', bbox_inches='tight', pad_inches=0.08, facecolor=face)",
  "plt.close(fig)",
].join("\n");

async function renderDwgToPdf(targetPath: string, theme: "dark" | "light"): Promise<Buffer> {
  const hash = getCacheKey(targetPath);
  const cacheDir = path.join(os.tmpdir(), "esp-dwg-pdf-cache");
  fs.mkdirSync(cacheDir, { recursive: true });
  const pdfCache = path.join(cacheDir, `${hash}-${theme}.pdf`);

  if (fs.existsSync(pdfCache) && fs.statSync(pdfCache).size > 0) {
    return fs.readFileSync(pdfCache);
  }

  const { dxfPath } = await convertDwgToDxf(targetPath);

  let rendered = false;
  for (const pyBin of [
    "python3",
    "python",
    "D:\\Repositories\\esp-core-api\\.venv\\Scripts\\python.exe",
  ]) {
    try {
      await execFileAsync(pyBin, ["-c", RENDER_PDF_PY, dxfPath, pdfCache, theme], {
        timeout: 45000,
        windowsHide: true,
      });
      if (fs.existsSync(pdfCache) && fs.statSync(pdfCache).size > 0) {
        rendered = true;
        break;
      }
    } catch {}
  }

  if (!rendered) {
    const container = process.env.CAD_RENDER_CONTAINER || "esp-dev-api-fastapi";
    const cDxf = `/tmp/dwg_${hash}.dxf`;
    const cPdf = `/tmp/dwg_${hash}_${theme}.pdf`;
    await execFileAsync("docker", ["cp", dxfPath, `${container}:${cDxf}`], {
      timeout: 15000,
      windowsHide: true,
    });
    await execFileAsync(
      "docker",
      ["exec", container, "python", "-c", RENDER_PDF_PY, cDxf, cPdf, theme],
      { timeout: 60000, windowsHide: true }
    );
    await execFileAsync("docker", ["cp", `${container}:${cPdf}`, pdfCache], {
      timeout: 15000,
      windowsHide: true,
    });
    execFileAsync("docker", ["exec", container, "rm", "-f", cDxf, cPdf], {
      timeout: 5000,
      windowsHide: true,
    }).catch(() => {});
  }

  if (!fs.existsSync(pdfCache) || fs.statSync(pdfCache).size === 0) {
    throw new Error("DWG render produced empty PDF");
  }

  return fs.readFileSync(pdfCache);
}

/**
 * Renders a .dwg file to a crisp infinite-zoom AutoCAD-quality VECTOR SVG via LibreDWG `dwg2dxf` + `ezdxf` + `matplotlib`,
 * cached permanently in temp storage keyed by file path, size, mtime, and theme.
 */
async function renderDwgToSvg(targetPath: string, theme: "dark" | "light"): Promise<Buffer> {
  const hash = getCacheKey(targetPath);
  const cacheDir = path.join(os.tmpdir(), "esp-dwg-svg-cache");
  fs.mkdirSync(cacheDir, { recursive: true });
  const svgCache = path.join(cacheDir, `${hash}-${theme}.svg`);

  if (fs.existsSync(svgCache) && fs.statSync(svgCache).size > 0) {
    return fs.readFileSync(svgCache);
  }

  const { dxfPath } = await convertDwgToDxf(targetPath);

  let rendered = false;
  for (const pyBin of [
    "python3",
    "python",
    "D:\\Repositories\\esp-core-api\\.venv\\Scripts\\python.exe",
  ]) {
    try {
      await execFileAsync(pyBin, ["-c", RENDER_PY, dxfPath, svgCache, theme], {
        timeout: 35000,
        windowsHide: true,
      });
      if (fs.existsSync(svgCache) && fs.statSync(svgCache).size > 0) {
        rendered = true;
        break;
      }
    } catch {
      // Try next Python or Docker container
    }
  }

  if (!rendered) {
    const container = process.env.CAD_RENDER_CONTAINER || "esp-dev-api-fastapi";
    const cDxf = `/tmp/dwg_${hash}.dxf`;
    const cSvg = `/tmp/dwg_${hash}_${theme}.svg`;
    await execFileAsync("docker", ["cp", dxfPath, `${container}:${cDxf}`], {
      timeout: 15000,
      windowsHide: true,
    });
    await execFileAsync(
      "docker",
      ["exec", container, "python", "-c", RENDER_PY, cDxf, cSvg, theme],
      { timeout: 45000, windowsHide: true }
    );
    await execFileAsync("docker", ["cp", `${container}:${cSvg}`, svgCache], {
      timeout: 15000,
      windowsHide: true,
    });
    execFileAsync("docker", ["exec", container, "rm", "-f", cDxf, cSvg], {
      timeout: 5000,
      windowsHide: true,
    }).catch(() => {});
  }

  if (!fs.existsSync(svgCache) || fs.statSync(svgCache).size === 0) {
    throw new Error("DWG render produced empty SVG");
  }

  return fs.readFileSync(svgCache);
}

function extractDwgThumbnail(buf: Buffer): { mime: string; data: Buffer } | null {
  try {
    if (buf.length < 32) return null;
    const imgOffset = buf.readUInt32LE(13);
    if (!imgOffset || imgOffset + 21 >= buf.length) return null;

    if (
      buf[imgOffset] !== 0x1f ||
      buf[imgOffset + 1] !== 0x25 ||
      buf[imgOffset + 2] !== 0x6d ||
      buf[imgOffset + 3] !== 0x07
    ) {
      return null;
    }

    const count = buf[imgOffset + 20];
    let pos = imgOffset + 21;

    for (let i = 0; i < count && pos + 9 <= buf.length; i++) {
      const code = buf[pos];
      const start = buf.readUInt32LE(pos + 1);
      const size = buf.readUInt32LE(pos + 5);
      pos += 9;

      if (size === 0 || start + size > buf.length) continue;

      if (code === 6) {
        return { mime: "image/png", data: buf.subarray(start, start + size) };
      }

      if (code === 2 && size > 40) {
        const dib = buf.subarray(start, start + size);
        const headerSize = dib.readUInt32LE(0);
        const bpp = dib.readUInt16LE(14);
        let bfOffBits = 14 + headerSize;
        if (bpp <= 8) {
          const usedColors = dib.readUInt32LE(32);
          const colorCount = usedColors || 1 << bpp;
          bfOffBits += colorCount * 4;
        }
        const fileHeader = Buffer.alloc(14);
        fileHeader.write("BM", 0, "ascii");
        fileHeader.writeUInt32LE(14 + dib.length, 2);
        fileHeader.writeUInt32LE(0, 6);
        fileHeader.writeUInt32LE(bfOffBits, 10);
        return { mime: "image/bmp", data: Buffer.concat([fileHeader, dib]) };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function GET(req: NextRequest) {
  let rawPath = req.nextUrl.searchParams.get("path") || "";
  if (!rawPath) {
    const key = req.nextUrl.searchParams.get("k") || "";
    if (key) {
      try {
        rawPath = Buffer.from(key, "base64url").toString("utf-8");
      } catch {
        return NextResponse.json({ error: "Invalid k parameter" }, { status: 400 });
      }
    }
  }
  if (!rawPath) {
    return NextResponse.json({ error: "Missing path parameter" }, { status: 400 });
  }

  const cleanRel = decodeURIComponent(rawPath)
    .replace(/^\/api\/media\//, "")
    .replace(/^\/+/, "");

  if (!cleanRel.toLowerCase().startsWith("winding-tools/")) {
    return NextResponse.json({ error: "Forbidden scope" }, { status: 403 });
  }

  const rootDir = path.resolve(resolveUploadsDir());
  const targetPath = path.resolve(rootDir, cleanRel);

  if (!targetPath.startsWith(rootDir + path.sep)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (path.extname(targetPath).toLowerCase() !== ".dwg") {
    return NextResponse.json({ error: "Only .dwg files are supported" }, { status: 400 });
  }

  if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
    return NextResponse.json({ error: "DWG file not found" }, { status: 404 });
  }

  const format = req.nextUrl.searchParams.get("format");

  // True AutoCAD-fidelity VECTOR PDF (exact logo, hatches, arrowheads, tables, title block, infinite zoom via PDF.js)
  if (format === "pdf") {
    const theme = req.nextUrl.searchParams.get("theme") === "light" ? "light" : "dark";
    const isStreamMode = req.nextUrl.searchParams.get("stream") === "1";
    try {
      const pdfBuf = await renderDwgToPdf(targetPath, theme);
      const headers: Record<string, string> = {
        "Content-Type": isStreamMode ? "application/octet-stream" : "application/pdf",
        "Content-Length": String(pdfBuf.byteLength),
        "Accept-Ranges": "bytes",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": isStreamMode
          ? "no-store, max-age=0"
          : "public, max-age=86400, stale-while-revalidate=604800",
      };
      if (!isStreamMode) {
        headers["Content-Disposition"] = `inline; filename*=UTF-8''${encodeURIComponent(path.basename(targetPath, ".dwg") + ".pdf")}`;
      }
      return new NextResponse(new Uint8Array(pdfBuf), {
        status: 200,
        headers,
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to render DWG vector PDF" },
        { status: 500 }
      );
    }
  }

  // Full AutoCAD-quality TRUE VECTOR SVG render (infinite zoom, zero pixelation)
  if (format === "render") {
    const theme = req.nextUrl.searchParams.get("theme") === "light" ? "light" : "dark";
    try {
      const svgBuf = await renderDwgToSvg(targetPath, theme);
      return new NextResponse(new Uint8Array(svgBuf), {
        status: 200,
        headers: {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        },
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to render DWG vector SVG" },
        { status: 500 }
      );
    }
  }

  if (format === "dxf") {
    try {
      const { dxfText } = await convertDwgToDxf(targetPath);
      return new NextResponse(dxfText, {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "public, max-age=3600",
        },
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to convert DWG to DXF" },
        { status: 500 }
      );
    }
  }

  const buf = fs.readFileSync(targetPath);
  const versionCode = buf.subarray(0, 6).toString("ascii");
  const versionLabel = DWG_VERSIONS[versionCode] || "AutoCAD DWG";
  const thumb = extractDwgThumbnail(buf);

  if (format === "image") {
    if (!thumb) {
      return NextResponse.json({ error: "No embedded preview in DWG" }, { status: 404 });
    }
    return new NextResponse(new Uint8Array(thumb.data), {
      status: 200,
      headers: {
        "Content-Type": thumb.mime,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  }

  const previewDataUrl = thumb
    ? `data:${thumb.mime};base64,${thumb.data.toString("base64")}`
    : null;

  return NextResponse.json(
    {
      fileName: path.basename(targetPath),
      versionCode,
      versionLabel,
      fileSizeBytes: buf.length,
      hasPreview: Boolean(previewDataUrl),
      previewDataUrl,
    },
    {
      headers: { "Cache-Control": "public, max-age=3600" },
    }
  );
}
