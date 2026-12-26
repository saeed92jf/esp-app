// src/lib/server/coding-workbook-loader.ts
import fs from "fs";
import path from "path";
import { parseCodingWorkbookFromBuffer } from "@/lib/coding-parser";
import { resolveEspDataDir } from "@/lib/server/esp-data-dir";
import type { CodingDataset } from "@/types/coding";

export function loadCodingWorkbookFromFile(filePath?: string): CodingDataset {
  const resolved =
    filePath ||
    [
      path.join(resolveEspDataDir(), "Coding.xlsx"),
      path.join(process.cwd(), "src", "lib", "server", "data", "Coding.xlsx"),
    ].find((p) => fs.existsSync(p));

  if (!resolved || !fs.existsSync(resolved)) {
    return { products: [], mtoDimensions: [], forms: [], materials: [] };
  }
  return parseCodingWorkbookFromBuffer(fs.readFileSync(resolved));
}
