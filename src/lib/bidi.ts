// src/lib/bidi.ts
// Helpers for Rule 57: Persian Text Right-Alignment & BiDi (Persian + English) Formatting

const PERSIAN_CHAR_RE = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

/**
 * Matches inline LTR runs inside Persian text so they can be isolated with <bdi dir="ltr">:
 * 1) Parenthesized Latin/ASCII-only expressions, e.g. "(P/O)", "(Pargasiran Co.)", "(P/O: 50143)"
 * 2) Codes, URLs, paths, or Latin phrases containing ASCII letters, e.g. "EPT4050148C Rev. 2", "DDP", "/api/media/..."
 * 3) ASCII numbers with separators, e.g. "50143", "14-05-2026"
 */
const LTR_RUN_RE =
  /(\([A-Za-z0-9][A-Za-z0-9\s.,:/\-_+&%#@'"]*\)|(?:https?:\/\/[^\s\u0600-\u06FF]+|\/[A-Za-z0-9._\-/]+)|[A-Za-z][A-Za-z0-9._\-/:+#@]*(?:\s+[A-Za-z0-9][A-Za-z0-9._\-/:+#@]*)*\.?|\d+(?:[.,:/\-]\d+)*)/g;

export function hasPersianText(text?: string | null): boolean {
  if (!text) return false;
  return PERSIAN_CHAR_RE.test(text);
}

export function getTextDir(
  text?: string | null,
  fallback: "rtl" | "ltr" = "ltr"
): "rtl" | "ltr" {
  return hasPersianText(text) ? "rtl" : fallback;
}

export interface BidiSegment {
  text: string;
  dir?: "ltr";
}

/**
 * Splits a mixed Persian + English string into segments so that inline Latin/code/number
 * tokens can be rendered inside `<bdi dir="ltr">` within a `dir="rtl"` container.
 */
export function splitBidiSegments(text: string): BidiSegment[] {
  if (!text || !hasPersianText(text)) {
    return [{ text }];
  }

  const segments: BidiSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(LTR_RUN_RE)) {
    const start = match.index ?? 0;
    const token = match[0];
    if (!token) continue;

    if (start > lastIndex) {
      segments.push({ text: text.slice(lastIndex, start) });
    }

    // Keep trailing sentence punctuation outside the LTR isolate when not part of a parenthesis/code
    const trailingPunctMatch =
      !token.startsWith("(") && token.endsWith(".") && !/[A-Za-z]\.$/.test(token)
        ? token.match(/^(.*?)(\.)$/)
        : null;

    if (trailingPunctMatch) {
      segments.push({ text: trailingPunctMatch[1], dir: "ltr" });
      segments.push({ text: trailingPunctMatch[2] });
    } else {
      segments.push({ text: token, dir: "ltr" });
    }

    lastIndex = start + token.length;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex) });
  }

  return segments;
}
