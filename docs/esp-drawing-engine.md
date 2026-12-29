# ESP Drawing Engine — Centralized CAD Infrastructure (Option A)

## 1. Installed Packages & Verified Licenses

| Package | Version | License | Role |
| --- | :---: | :---: | --- |
| `@mlightcad/cad-simple-viewer` | `1.9.0` | **`MIT`** | Official WebGL/Three.js 2D CAD viewer (`AcApDocManager`, `AcTrView2d`) |
| `@mlightcad/three-renderer` | `1.9.0` | **`MIT`** | Official Three.js entity renderer |
| `@mlightcad/data-model` | `1.16.31` | **`MIT`** | Official CAD database & entity model |
| `@mlightcad/mtext-parser` | `1.5.8` | **`MIT`** | Official MTEXT parser |
| `@mlightcad/mtext-renderer` | `0.13.19` | **`MIT`** | Official MTEXT worker renderer (`/mlightcad/mtext-renderer-worker.js`) |
| `three` | `^0.186.1` | **`MIT`** | Shared WebGL engine (verified compatible with `ToolModel3DViewer`) |
| `lodash-es` | `4.17.21` | **`MIT`** | Peer dependency of MLightCAD |
| `@velipso/polybool` | `^1.1.1` | **`MIT`** | Peer dependency of `@mlightcad/three-renderer` |
| `dxf-parser` | `1.1.2` | **`MIT`** | Pure-TS fallback / lightweight measurement adapter (`DxfParserAdapter`) |
| `@mlightcad/libredwg-web` | `0.10.1` | **`GPL-3.0`** | **Isolated** behind `MLightCadAdapter` for internal DWG evaluation only |

> **GPL-3.0 Isolation Rule:** `@mlightcad/cad-simple-viewer` does **not** register any GPL-3.0 DWG converter by default. `MLightCadViewerCanvas` runs purely on **MIT** packages with zero external CDN requests.

## 2. Local Static Assets

- `public/mlightcad/mtext-renderer-worker.js` — MTEXT Web Worker for `@mlightcad/cad-simple-viewer`
- `public/libredwg/{dist,wasm}/` — Isolated local WASM runtime for internal GPL evaluation

## 3. Public Components & Exports (`@/modules/esp-drawing`)

- `<MLightCadViewerCanvas source={fileOrUrl} />` — Official MLightCAD WebGL/Three.js viewer (`MIT`).
- `<DrawingViewer source={fileOrUrl} />` — Integrated ESP CORE viewer with Layers, Properties, Measurements, Diagnostics (JSON export), and `POINT`/`SOLID`/`HATCH`/`LWPOLYLINE` bulge support.
- `useDrawingEngine()` — Headless hook wrapping `IDrawingEngine`.

## 4. Regression Baseline (`Wire50.dwg` / `Wire50.dxf`)

- File: `Wire50.dwg` (`AC1021`, AutoCAD 2007, `238,336 bytes`, untouched)
- `Wire50.dxf` via `DxfParserAdapter`: **`360` entities**, **`360` rendered**, **`0` skipped**, **`0` failed**, **`18` `POINT` entities**, **`13` layers**, **`46` blocks**, **`$INSUNITS=4` (`mm`)**.

## 5. Known Limitations

- 3D DWG solid rendering is not enabled (`supports3D: false`).
- `SHX` fonts (`ROMANS.shx`, `romant.shx`, `amgdt.shx`, `isocp.shx`, `bigfont.shx`) are reported in diagnostics when missing.
- For **100% AutoCAD-identical print/reference fidelity** (Euroslot Pars logo, `HATCH`, `DIMENSION` arrowheads, ISO tables), Winding Tools provides the **`Exact CAD (Vector PDF)`** tab alongside **`Layers & Measure`**.
