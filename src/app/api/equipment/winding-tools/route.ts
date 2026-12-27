import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function resolveWindingToolsJsonPath(): string | null {
  const candidates = [
    process.env.ESP_DATA_DIR ? path.join(process.env.ESP_DATA_DIR, "winding_tools.json") : "",
    "D:\\ESP_DATA\\live\\data\\winding_tools.json",
    "/app/data_store/winding_tools.json",
  ].filter(Boolean);

  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) return p;
    } catch {}
  }
  return null;
}

export async function GET() {
  const filePath = resolveWindingToolsJsonPath();
  if (!filePath) {
    return NextResponse.json(
      { error: "winding_tools.json not found in ESP_DATA" },
      { status: 404 }
    );
  }
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const data = JSON.parse(raw);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to read winding tools data" },
      { status: 500 }
    );
  }
}
