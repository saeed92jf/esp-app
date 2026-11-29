// src/app/api/esp-coding/dataset/route.ts
import { NextResponse } from "next/server";
import { loadCodingWorkbookFromFile } from "@/lib/server/coding-workbook-loader";
import type { CodingDataset } from "@/types/coding";

let cachedDataset: CodingDataset | null = null;
let cachedAt = 0;

export async function GET() {
  try {
    if (!cachedDataset || Date.now() - cachedAt > 3600000) {
      cachedDataset = loadCodingWorkbookFromFile();
      cachedAt = Date.now();
    }
    return NextResponse.json(cachedDataset);
  } catch (err: unknown) {
    console.error("GET /api/esp-coding/dataset error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load coding dataset" },
      { status: 500 }
    );
  }
}
