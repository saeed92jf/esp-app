import type { DrawingFileFormat, DrawingSource } from "../types";
import { sanitizeFileName, validateDrawingFile } from "../utils/drawing-validation";

export interface ResolvedDrawingFile {
  buffer: ArrayBuffer;
  fileName: string;
  format: DrawingFileFormat;
  byteLength: number;
}

/**
 * Resolves a local File, Blob, ArrayBuffer, or same-origin URL strictly for local browser parsing.
 * Never uploads the drawing to any backend or third-party conversion service.
 */
export async function resolveDrawingSource(
  source: DrawingSource,
  fallbackFileName = "drawing.dwg"
): Promise<ResolvedDrawingFile> {
  let buffer: ArrayBuffer;
  let fileName = fallbackFileName;

  if (typeof File !== "undefined" && source instanceof File) {
    fileName = source.name || fallbackFileName;
    buffer = await source.arrayBuffer();
  } else if (typeof Blob !== "undefined" && source instanceof Blob) {
    buffer = await source.arrayBuffer();
  } else if (source instanceof ArrayBuffer) {
    buffer = source;
  } else if (typeof source === "string") {
    const cleanUrl = source.trim();
    const urlName = cleanUrl.split("?")[0].split("/").pop();
    if (urlName && !fallbackFileName) {
      fileName = decodeURIComponent(urlName);
    } else if (urlName && fallbackFileName === "drawing.dwg") {
      fileName = decodeURIComponent(urlName);
    }
    const res = await fetch(cleanUrl, { cache: "force-cache" });
    if (!res.ok) {
      throw new Error(`Failed to fetch drawing (${res.status})`);
    }
    buffer = await res.arrayBuffer();
  } else {
    throw new Error("Unsupported drawing source");
  }

  const safeName = sanitizeFileName(fileName);
  const validation = validateDrawingFile(safeName, buffer.byteLength);
  if (!validation.valid || !validation.format) {
    throw new Error(validation.errorEn || "Invalid drawing file");
  }

  return {
    buffer,
    fileName: safeName,
    format: validation.format,
    byteLength: buffer.byteLength,
  };
}
