import fs from "fs";
import path from "path";

/**
 * Resolves the persistent ESP live data directory across native Windows
 * (`D:\ESP_DATA\live\data`) and Linux Docker (`/app/data_store` or `ESP_DATA_DIR`).
 */
export function resolveEspDataDir(): string {
  const candidates = [
    process.env.ESP_DATA_DIR,
    "D:\\ESP_DATA\\live\\data",
    "/app/data_store",
    "\\\\S-jalilipc\\esp_data2\\live\\data",
    path.join(process.cwd(), "..", "..", "ESP_DATA", "live", "data"),
  ].filter(Boolean) as string[];

  for (const dir of candidates) {
    try {
      if (fs.existsSync(dir)) return dir;
    } catch {}
  }

  return (
    process.env.ESP_DATA_DIR ||
    (process.platform === "win32" ? "D:\\ESP_DATA\\live\\data" : "/app/data_store")
  );
}

/**
 * Resolves the persistent ESP live uploads directory across native Windows
 * (`D:\ESP_DATA\live\uploads`) and Linux Docker (`/data/uploads` or `ESP_UPLOADS_DIR`).
 */
export function resolveEspUploadsDir(): string {
  const candidates = [
    process.env.ESP_UPLOADS_DIR,
    "/data/uploads",
    "D:\\ESP_DATA\\live\\uploads",
    "\\\\S-jalilipc\\esp_data2\\live\\uploads",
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
