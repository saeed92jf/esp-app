/**
 * Strict No-JSON Business Storage Guard (Rule 62).
 *
 * Blocks adding new JSON file writes (`writeFileSync`/`writeFile`/`appendFileSync`
 * with `JSON.stringify` or targeting `.json` / `LIVE_DATA_PATH`) or committing
 * unauthorized `.json` data files inside `esp-app`.
 *
 * Usage:
 *   node scripts/check-no-json-storage.mjs           # Full repo scan (CI)
 *   node scripts/check-no-json-storage.mjs --staged  # Git pre-commit scan
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

// Frozen legacy baseline counts (relative path -> max allowed JSON write occurrences).
// New files default to 0. Existing files may ONLY decrease, never increase.
const LEGACY_JSON_WRITE_BASELINE = {
  "src/app/api/admin/audit-logs/route.ts": 1,
  "src/app/api/esp-coding/images/route.ts": 1,
  "src/app/api/esp-coding/media/route.ts": 1,
  "src/app/api/products/[slug]/lifecycle/route.ts": 1,
  "src/app/api/products/[slug]/media/route.ts": 1,
  "src/app/api/warehouse/route.ts": 1,
  "src/lib/server/admin-store.ts": 1,
  "src/lib/server/esp-coding-store.ts": 1,
  "src/lib/server/organization-store.ts": 2,
  "src/lib/server/user-profile-store.ts": 2,
};

const LEGACY_JSON_PATH_WRITE_BASELINE = {
  "src/app/api/admin/audit-logs/route.ts": 1,
  "src/app/api/admin/users/import/route.ts": 1,
  "src/app/api/esp-coding/images/route.ts": 1,
  "src/app/api/warehouse/route.ts": 1,
  "src/lib/server/admin-store.ts": 1,
  "src/lib/server/esp-coding-store.ts": 1,
};

const ALLOWED_JSON_PATTERNS = [
  /^(package|package-lock|tsconfig(\..*)?|components|jsconfig|biome|vercel|next-intl)\.json$/i,
  /^\.eslintrc\.json$/i,
  /^\.(vscode|devcontainer)\//,
  /^messages\/.+\.json$/i,
  /^src\/modules\/[^/]+\/messages\/.+\.json$/i,
  /^src\/.*\/messages\/.+\.json$/i,
  /^public\/emojibase\//,
  /^public\/mlightcad\/fonts\/fonts\.json$/i,
  /^public\/manifest(\..*)?\.json$/i,
  /^tests\/fixtures\//,
  /^docs\//,
  /^scripts\/.+\.json$/i,
  /^\.github\//,
];

// Frozen legacy tracked JSON files (existing prior to Rule 62). No NEW files may be added.
const LEGACY_TRACKED_JSON_ALLOWLIST = new Set([
  "migration/esp-wp-discovery.json",
  "migration/migration-report.json",
  "migration/source-manifest.json",
  "public/diagrams/API Web Diagram.json",
]);

const JSON_STRINGIFY_WRITE_RE =
  /(?:writeFileSync|writeFile|appendFileSync|appendFile)\s*\([^;]*?JSON\.stringify/gs;
const JSON_PATH_WRITE_RE =
  /(?:writeFileSync|writeFile|appendFileSync|appendFile)\s*\([^)]*(?:\.json|LIVE_DATA_PATH|persistentFile|manifestPath|targetPath|liveFile|tempFile|dataPath)/gi;

function getGitFiles(staged) {
  const args = staged
    ? ["diff", "--cached", "--name-only", "--diff-filter=ACM"]
    : ["ls-files"];
  try {
    const out = execFileSync("git", args, { cwd: REPO_ROOT, encoding: "utf-8" });
    return out
      .split(/\r?\n/)
      .map((s) => s.trim().replace(/\\/g, "/"))
      .filter(Boolean);
  } catch {
    return [];
  }
}

function walkSourceFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".next") continue;
      out.push(...walkSourceFiles(full));
    } else if (/\.(ts|tsx|js|mjs|cjs)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function countMatches(re, text) {
  const m = text.match(re);
  return m ? m.length : 0;
}

function isAllowedJson(relPath) {
  return (
    LEGACY_TRACKED_JSON_ALLOWLIST.has(relPath) ||
    ALLOWED_JSON_PATTERNS.some((re) => re.test(relPath))
  );
}

const staged = process.argv.includes("--staged");
const violations = [];

const gitFiles = getGitFiles(staged);
const jsonFiles = gitFiles.filter((f) => f.toLowerCase().endsWith(".json"));
const codeFiles = staged
  ? gitFiles
      .filter((f) => f.startsWith("src/") && /\.(ts|tsx|js|mjs|cjs)$/.test(f))
      .map((f) => path.join(REPO_ROOT, f))
      .filter((p) => fs.existsSync(p))
  : walkSourceFiles(path.join(REPO_ROOT, "src"));

for (const filePath of codeFiles) {
  const rel = path.relative(REPO_ROOT, filePath).replace(/\\/g, "/");
  const src = fs.readFileSync(filePath, "utf-8");

  const c1 = countMatches(JSON_STRINGIFY_WRITE_RE, src);
  const b1 = LEGACY_JSON_WRITE_BASELINE[rel] ?? 0;
  if (c1 > b1) {
    violations.push(
      `${rel}: found ${c1} JSON.stringify file write(s) (allowed legacy baseline: ${b1}). Persist data via PostgreSQL API instead.`
    );
  }

  const c2 = countMatches(JSON_PATH_WRITE_RE, src);
  const b2 = LEGACY_JSON_PATH_WRITE_BASELINE[rel] ?? 0;
  if (c2 > b2) {
    violations.push(
      `${rel}: found ${c2} writeFile call(s) targeting a JSON data path (allowed legacy baseline: ${b2}). Persist data via PostgreSQL API instead.`
    );
  }
}

for (const jf of jsonFiles) {
  if (!isAllowedJson(jf)) {
    violations.push(
      `${jf}: committing business/data .json files is forbidden (Rule 62). Use PostgreSQL migrations/seeds instead.`
    );
  }
}

if (violations.length > 0) {
  console.error("[NO-JSON GUARD] BLOCKED! Rule 62 violation(s) detected:\n");
  for (const v of violations) {
    console.error(`  - ${v}`);
  }
  console.error(
    "\nAll business/application data MUST be stored in PostgreSQL (via FastAPI + Alembic). See GEMINI.md Rule 62."
  );
  process.exit(1);
}

console.log(
  `[NO-JSON GUARD] OK (${staged ? "staged" : "full"} scan) - Checked ${codeFiles.length} source file(s) and ${jsonFiles.length} JSON file(s).`
);
