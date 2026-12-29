import { NextRequest, NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

export const runtime = "nodejs";
export const maxDuration = 60;

const execFileAsync = promisify(execFile);

const MAX_DWG_BYTES = 50 * 1024 * 1024; // 50 MB
const CONVERTER_TIMEOUT_MS = 45_000;

async function fileExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function findExecutable(names: string[]): Promise<string | null> {
  const pathEnv = process.env.PATH || "";
  const dirs = pathEnv.split(path.delimiter).filter(Boolean);
  for (const name of names) {
    if (path.isAbsolute(name) && (await fileExists(name))) return name;
    for (const dir of dirs) {
      const candidate = path.join(dir, name);
      if (await fileExists(candidate)) return candidate;
    }
  }
  return null;
}

async function convertWithLibreDwg(
  exe: string,
  inputDwg: string,
  outputDxf: string
): Promise<boolean> {
  await execFileAsync(exe, ["-y", "-o", outputDxf, inputDwg], {
    timeout: CONVERTER_TIMEOUT_MS,
  });
  return fileExists(outputDxf);
}

async function convertWithOda(
  exe: string,
  inputDir: string,
  outputDir: string,
  fileName: string
): Promise<string | null> {
  // ODAFileConverter <inDir> <outDir> ACAD2018 DXF 0 1 <filter>
  await execFileAsync(
    exe,
    [inputDir, outputDir, "ACAD2018", "DXF", "0", "1", fileName],
    { timeout: CONVERTER_TIMEOUT_MS }
  );
  const baseName = fileName.replace(/\.dwg$/i, "");
  const expected = path.join(outputDir, `${baseName}.dxf`);
  return (await fileExists(expected)) ? expected : null;
}

async function convertWithAcCoreConsole(
  exe: string,
  inputDwg: string,
  outputDxf: string,
  workDir: string
): Promise<boolean> {
  const scriptPath = path.join(workDir, "convert.scr");
  const outLispPath = outputDxf.replace(/\\/g, "/");
  // Wait-free AutoLISP DXFOUT: exports DXF R2018/ASCII (16 decimal places) then exits cleanly
  const scriptContent = [
    `(command "_.DXFOUT" "${outLispPath}" "_V" "2018" "16")`,
    `_.QUIT`,
    `_Y`,
    ``,
  ].join("\r\n");

  await fs.writeFile(scriptPath, scriptContent, "ascii");

  try {
    await execFileAsync(exe, ["/i", inputDwg, "/s", scriptPath, "/l", "en-US"], {
      timeout: CONVERTER_TIMEOUT_MS,
      windowsHide: true,
    });
  } catch {
    // accoreconsole sometimes exits non-zero on QUIT even after writing a valid DXF
  }

  return fileExists(outputDxf);
}

export async function POST(req: NextRequest) {
  let workDir: string | null = null;
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "No DWG file provided." },
        { status: 400 }
      );
    }

    const originalName = file.name || "drawing.dwg";
    if (!originalName.toLowerCase().endsWith(".dwg")) {
      return NextResponse.json(
        { ok: false, error: "Only .dwg files are supported by this endpoint." },
        { status: 400 }
      );
    }

    if (file.size > MAX_DWG_BYTES) {
      return NextResponse.json(
        { ok: false, error: "DWG file exceeds the 50 MB preview limit." },
        { status: 413 }
      );
    }

    workDir = await fs.mkdtemp(path.join(os.tmpdir(), "esp-dwg2dxf-"));
    const inDir = path.join(workDir, "in");
    const outDir = path.join(workDir, "out");
    await fs.mkdir(inDir, { recursive: true });
    await fs.mkdir(outDir, { recursive: true });

    const safeFileName = "input.dwg";
    const inputDwg = path.join(inDir, safeFileName);
    const outputDxf = path.join(outDir, "output.dxf");

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(inputDwg, buffer);

    let convertedDxfPath: string | null = null;
    let converterUsed = "";

    // 1. Prefer LibreDWG dwg2dxf (fast, Linux Docker + optional Windows)
    const dwg2dxfExe = await findExecutable(["dwg2dxf", "dwg2dxf.exe"]);
    if (dwg2dxfExe) {
      try {
        if (await convertWithLibreDwg(dwg2dxfExe, inputDwg, outputDxf)) {
          convertedDxfPath = outputDxf;
          converterUsed = "libredwg";
        }
      } catch {
        // Fallback to next converter
      }
    }

    // 2. Fallback: ODA File Converter
    if (!convertedDxfPath) {
      const odaExe = await findExecutable([
        "ODAFileConverter",
        "ODAFileConverter.exe",
        "C:\\Program Files\\ODA\\ODAFileConverter\\ODAFileConverter.exe",
      ]);
      if (odaExe) {
        try {
          convertedDxfPath = await convertWithOda(odaExe, inDir, outDir, safeFileName);
          if (convertedDxfPath) converterUsed = "oda";
        } catch {
          // Fallback to next converter
        }
      }
    }

    // 3. Fallback: AutoCAD Core Console (Windows)
    if (!convertedDxfPath) {
      const acCoreCandidates = [
        process.env.AUTOCAD_CORE_CONSOLE || "",
        "C:\\Program Files\\Autodesk\\AutoCAD 2027\\accoreconsole.exe",
        "C:\\Program Files\\Autodesk\\AutoCAD 2026\\accoreconsole.exe",
        "C:\\Program Files\\Autodesk\\AutoCAD 2025\\accoreconsole.exe",
        "C:\\Program Files\\Autodesk\\AutoCAD 2024\\accoreconsole.exe",
        "C:\\Program Files\\Autodesk\\AutoCAD 2023\\accoreconsole.exe",
        "C:\\Program Files\\Autodesk\\AutoCAD 2022\\accoreconsole.exe",
        "accoreconsole.exe",
        "accoreconsole",
      ].filter(Boolean);

      const acCoreExe = await findExecutable(acCoreCandidates);
      if (acCoreExe) {
        if (await convertWithAcCoreConsole(acCoreExe, inputDwg, outputDxf, workDir)) {
          convertedDxfPath = outputDxf;
          converterUsed = "accoreconsole";
        }
      }
    }

    if (!convertedDxfPath) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "No DWG-to-DXF converter is available on this server (install LibreDWG dwg2dxf, ODAFileConverter, or AutoCAD Core Console).",
        },
        { status: 501 }
      );
    }

    const dxfText = await fs.readFile(convertedDxfPath, "utf-8");
    return NextResponse.json({
      ok: true,
      dxfText,
      fileName: originalName,
      converter: converterUsed,
    });
  } catch (err: any) {
    console.error("POST /api/tenders/dwg-to-dxf error:", err);
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to convert DWG to DXF." },
      { status: 500 }
    );
  } finally {
    if (workDir) {
      await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}
