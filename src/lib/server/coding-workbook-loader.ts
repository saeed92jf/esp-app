// src/lib/server/coding-workbook-loader.ts
import fs from "fs";
import path from "path";
import { parseCodingWorkbookFromBuffer } from "@/lib/coding-parser";
import type { CodingDataset } from "@/types/coding";

export function loadCodingWorkbookFromFile(filePath?: string): CodingDataset {
  const resolved =
    filePath ||
    [
      path.join(process.cwd(), "src", "lib", "server", "data", "Coding.xlsx"),
      path.join(process.cwd(), "esp-app", "src", "lib", "server", "data", "Coding.xlsx"),
    ].find((p) => fs.existsSync(p));

  if (!resolved || !fs.existsSync(resolved)) {
    return { products: [], mtoDimensions: [], forms: [], materials: [] };
  }
  return parseCodingWorkbookFromBuffer(fs.readFileSync(resolved));
}
