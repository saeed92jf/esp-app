import fs from "fs";
import path from "path";

/**
 * Resolves the persistent ESP live data directory across native Windows
 * (`D:\ESP_DATA\live\data`) and Linux Docker (`/app/data_store` or `ESP_DATA_DIR`).
 */
export function resolveEspDataDir(): string {
  const isProd = process.env.NODE_ENV === "production";
  const preferredWin = isProd ? "D:\\ESP_DATA\\live\\data" : "D:\\ESP_DATA\\dev\\data";
  const candidates = [
    process.env.ESP_DATA_DIR,
    preferredWin,
    "/app/data_store",
    ...(isProd
      ? ["\\\\S-jalilipc\\ESP_DATA\\live\\data", "\\\\S-jalilipc\\esp_data2\\live\\data"]
      : ["\\\\S-jalilipc\\ESP_DATA\\live\\data"]),
  ].filter(Boolean) as string[];

  for (const dir of candidates) {
    try {
      if (fs.existsSync(dir)) return dir;
    } catch {}
  }

  return (
    process.env.ESP_DATA_DIR ||
    (process.platform === "win32" ? preferredWin : "/app/data_store")
  );
}

/**
 * Resolves the persistent ESP live uploads directory across native Windows
 * (`D:\ESP_DATA\live\uploads`) and Linux Docker (`/data/uploads` or `ESP_UPLOADS_DIR`).
 */
export function resolveEspUploadsDir(): string {
  const isProd = process.env.NODE_ENV === "production";
  const preferredWin = isProd ? "D:\\ESP_DATA\\live\\uploads" : "D:\\ESP_DATA\\dev\\uploads";
  const candidates = [
    process.env.ESP_UPLOADS_DIR,
    "/data/uploads",
    preferredWin,
    "\\\\S-jalilipc\\ESP_DATA\\live\\uploads",
    ...(isProd ? ["\\\\S-jalilipc\\esp_data2\\live\\uploads"] : []),
  ].filter(Boolean) as string[];

  for (const dir of candidates) {
    try {
      if (fs.existsSync(dir)) return dir;
    } catch {}
  }

  return (
    process.env.ESP_UPLOADS_DIR ||
    (process.platform === "win32" ? preferredWin : "/data/uploads")
  );
}
