import type { RawLibreDwgInstance } from "./mlightcad.types";

export interface LoadedLibreDwg {
  instance: RawLibreDwgInstance;
  dwgFileType: number;
  dxfFileType: number;
}

let cachedPromise: Promise<LoadedLibreDwg> | null = null;

interface LibreDwgModuleLike {
  LibreDwg: {
    create: (filepath?: string) => Promise<RawLibreDwgInstance>;
  };
  Dwg_File_Type: {
    DWG: number;
    DXF: number;
  };
}

/**
 * Loads the local LibreDWG WebAssembly module natively in the browser from `/libredwg/`.
 * Uses a runtime dynamic import so Next.js Turbopack/Webpack never attempt to bundle
 * Emscripten's Node-only conditional imports (`node:module`, `node:fs`, `node:crypto`).
 * Zero external CDN calls, zero file uploads — 100% local browser execution.
 */
export async function loadLibreDwgWasm(wasmBasePath = "/libredwg/wasm"): Promise<LoadedLibreDwg> {
  if (!cachedPromise) {
    cachedPromise = (async () => {
      const normalizedBase = wasmBasePath.replace(/\/+$/, "");
      // Native browser ESM import bypassing Turbopack/Webpack static analysis
      const runtimeImport = new Function("url", "return import(url)") as (
        url: string
      ) => Promise<LibreDwgModuleLike>;
      const mod = await runtimeImport("/libredwg/dist/libredwg-web.js");
      const instance = await mod.LibreDwg.create(normalizedBase);
      return {
        instance,
        dwgFileType: mod.Dwg_File_Type.DWG,
        dxfFileType: mod.Dwg_File_Type.DXF,
      };
    })().catch((err) => {
      cachedPromise = null;
      throw err;
    });
  }
  return cachedPromise;
}

export function resetLibreDwgLoader(): void {
  cachedPromise = null;
}
