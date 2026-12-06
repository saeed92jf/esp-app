// src/modules/projects/utils/format-remark.ts

export type RemarkBlock =
  | { type: "heading"; text: string }
  | { type: "kv"; key: string; value: string }
  | { type: "bullet"; text: string }
  | { type: "paragraph"; text: string };

const NOISE_LINE_RE = /^[=\-_*~]{4,}$/;
const BULLET_PREFIX_RE = /^[➢•▪▸►\-*]+\s*/;

function isAllCapsHeading(line: string): boolean {
  const cleaned = line.replace(/[:\-–—\s/&().,0-9]/g, "");
  if (cleaned.length < 3) return false;
  return /^[A-Z]+$/.test(cleaned) && /[A-Z]{3,}/.test(cleaned);
}

/**
 * Parse semicolon- and newline-delimited technical remarks into structured
 * headings, key-value pairs, bullet lists, and merged prose paragraphs.
 */
export function parseRemarkBlocks(raw: string): RemarkBlock[] {
  const rawSegments = raw
    .split(/[;؛\r\n]+/)
    .map((s) => s.replace(/\s{2,}/g, " ").trim())
    .filter((s) => s.length > 0 && !NOISE_LINE_RE.test(s));

  const blocks: RemarkBlock[] = [];
  let inListContext = false;

  const pushParagraph = (text: string) => {
    const prev = blocks[blocks.length - 1];
    const startsContinuation = /^[a-z(,)]/.test(text);
    const prevEndedSentence = prev?.type === "paragraph" && /[.!?:؟]$/.test(prev.text);
    if (prev?.type === "paragraph" && (!prevEndedSentence || startsContinuation)) {
      prev.text = `${prev.text} ${text}`;
    } else {
      blocks.push({ type: "paragraph", text });
    }
  };

  for (const seg of rawSegments) {
    const hasBulletMarker = BULLET_PREFIX_RE.test(seg);
    const stripped = seg.replace(BULLET_PREFIX_RE, "").trim();
    if (!stripped || NOISE_LINE_RE.test(stripped)) continue;

    // 1. Standalone heading (ALL CAPS or short label ending with ':')
    if (
      !hasBulletMarker &&
      (isAllCapsHeading(stripped) || (/^[^:]{2,45}:$/.test(stripped) && !stripped.includes(".")))
    ) {
      inListContext = stripped.endsWith(":");
      blocks.push({ type: "heading", text: stripped.replace(/:$/, "").trim() });
      continue;
    }

    // 2. Key: Value line
    const kvMatch = !hasBulletMarker && stripped.match(/^([^:]{2,45}):\s+(.+)$/);
    if (kvMatch && !/^https?$/i.test(kvMatch[1].trim())) {
      inListContext = false;
      blocks.push({
        type: "kv",
        key: kvMatch[1].trim(),
        value: kvMatch[2].trim(),
      });
      continue;
    }

    // 3. Intro line ending with ':' -> paragraph + enable list context for following short items
    if (stripped.endsWith(":") && stripped.length > 45) {
      inListContext = true;
      pushParagraph(stripped);
      continue;
    }

    // 4. Explicit bullet or short list item inside list context
    if (hasBulletMarker || (inListContext && stripped.length <= 90 && !stripped.endsWith("."))) {
      blocks.push({ type: "bullet", text: stripped });
      continue;
    }

    // 5. Prose paragraph (reset list context if it's a full sentence)
    if (stripped.endsWith(".")) {
      inListContext = false;
    }
    pushParagraph(stripped);
  }

  return blocks;
}
