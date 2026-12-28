import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const TELEGRAM_BOT_UI_URL = (
  process.env.TELEGRAM_BOT_UI_URL || "http://127.0.0.1:8765"
).replace(/\/+$/, "");

const ALLOWED_PATHS = new Set([
  "config",
  "status",
  "test-token",
  "ai/models",
  "ai/test",
  "bot/start",
  "bot/discover",
  "bot/stop",
  "routes",
  "routes/provision",
  "routes/delete",
  "telethon/status",
  "telethon/config",
  "telethon/send-code",
  "telethon/sign-in",
]);

function redactBotToken(line: string): string {
  return line.replace(/\/bot\d+:[A-Za-z0-9_-]+/g, "/bot***REDACTED***");
}

async function proxy(
  req: NextRequest,
  ctx: { params: Promise<{ path?: string[] }> }
) {
  const { path = [] } = await ctx.params;
  const key = path.join("/");
  if (!ALLOWED_PATHS.has(key)) {
    return NextResponse.json({ detail: "Unsupported telegram-bot endpoint" }, { status: 404 });
  }

  const url = `${TELEGRAM_BOT_UI_URL}/api/${key}`;
  const timeoutMs = key === "ai/test" || key === "ai/models" ? 45000 : 15000;

  const init: RequestInit = {
    method: req.method,
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.text();
  }

  try {
    const res = await fetch(url, init);
    const data = await res.json().catch(() => ({}));
    if (key === "status" && Array.isArray(data?.logs)) {
      data.logs = data.logs.map((l: unknown) =>
        typeof l === "string" ? redactBotToken(l) : l
      );
    }
    if (key === "config" && req.method === "GET" && data && typeof data === "object") {
      // Never expose raw Gemini API key to browser; it is managed in AI Settings.
      delete (data as Record<string, unknown>).gemini_api_key;
      delete (data as Record<string, unknown>).gemini_image_api_key;
    }
    return NextResponse.json(data, { status: res.status });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to connect to Telegram bot container";
    return NextResponse.json(
      { ok: false, offline: true, detail: message },
      { status: 502 }
    );
  }
}

export const GET = proxy;
export const POST = proxy;
