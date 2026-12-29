// src/app/api/esp-coding/dataset/route.ts
import { NextResponse } from "next/server";
import { loadCodingWorkbookFromFile } from "@/lib/server/coding-workbook-loader";
import type { CodingDataset } from "@/types/coding";

const DATASET_SCHEMA_VERSION = 18;
let cachedDataset: CodingDataset | null = null;
let cachedVersion = 0;
let cachedAt = 0;

export async function GET() {
  try {
    if (
      !cachedDataset ||
      cachedVersion !== DATASET_SCHEMA_VERSION ||
      Date.now() - cachedAt > 300000
    ) {
      cachedDataset = loadCodingWorkbookFromFile();
      cachedVersion = DATASET_SCHEMA_VERSION;
      cachedAt = Date.now();
    }
    return NextResponse.json(cachedDataset, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (err: unknown) {
    console.error("GET /api/esp-coding/dataset error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load coding dataset" },
      { status: 500 }
    );
  }
}
