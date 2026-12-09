import fs from "fs";
import path from "path";

/**
 * Resolves the persistent ESP live data directory across native Windows
 * (`C:\ESP_DATA\live\data`) and Linux Docker (`/app/data_store` or `ESP_DATA_DIR`).
 */
export function resolveEspDataDir(): string {
  const candidates = [
    process.env.ESP_DATA_DIR,
    "C:\\ESP_DATA\\live\\data",
    "/app/data_store",
    path.join(process.cwd(), "..", "..", "ESP_DATA", "live", "data"),
  ].filter(Boolean) as string[];

  for (const dir of candidates) {
    try {
      if (fs.existsSync(dir)) return dir;
    } catch {}
  }

  return (
    process.env.ESP_DATA_DIR ||
    (process.platform === "win32" ? "C:\\ESP_DATA\\live\\data" : "/app/data_store")
  );
}
