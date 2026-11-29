import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

interface ExperienceDataset {
  fields: Array<{ id: number; name: string; columnNos: number[] }>;
  headers: string[];
  projects: Array<Record<string, string | number>>;
}

let cachedDataset: ExperienceDataset | null = null;

function loadDataset(): ExperienceDataset {
  if (cachedDataset) return cachedDataset;
  const filePath = path.join(process.cwd(), "data", "esp-experience.json");
  const raw = fs.readFileSync(filePath, "utf-8");
  cachedDataset = JSON.parse(raw) as ExperienceDataset;
  return cachedDataset;
}

export async function GET() {
  try {
    const dataset = loadDataset();
    return NextResponse.json(dataset);
  } catch (err) {
    console.error("Failed to load esp-experience.json:", err);
    return NextResponse.json(
      { error: "Failed to load ESP Project Experience dataset" },
      { status: 500 }
    );
  }
}
