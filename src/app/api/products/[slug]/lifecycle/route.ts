import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { BACKEND_API_URL } from '@/lib/server/backend-config';
import { resolveEspDataDir } from '@/lib/server/esp-data-dir';
import { AUTH_TOKEN_KEY } from '@/services/core/types';
import type {
  ProductLifecycleData,
  ProductLifecycleEntry,
} from '@/modules/products/types';

const MAP_FILENAME = 'esp_product_lifecycle_map.json';

function resolveAuthHeader(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization');
  if (authHeader) return authHeader;
  const cookieToken =
    req.cookies.get(AUTH_TOKEN_KEY)?.value ||
    req.cookies.get('esp_auth_token')?.value;
  return cookieToken ? `Bearer ${cookieToken}` : null;
}

function readMap(): Record<string, ProductLifecycleData> {
  const dir = resolveEspDataDir();
  const fp = path.join(dir, MAP_FILENAME);
  if (!fs.existsSync(fp)) return {};
  try {
    return JSON.parse(fs.readFileSync(fp, 'utf-8')) as Record<
      string,
      ProductLifecycleData
    >;
  } catch {
    return {};
  }
}

function writeMap(data: Record<string, ProductLifecycleData>): void {
  const dir = resolveEspDataDir();
  fs.mkdirSync(dir, { recursive: true });
  const fp = path.join(dir, MAP_FILENAME);
  fs.writeFileSync(fp, JSON.stringify(data, null, 2), 'utf-8');
}

function sanitizeEntry(raw: unknown): ProductLifecycleEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  const referenceCode =
    typeof candidate.referenceCode === 'string'
      ? candidate.referenceCode.trim().slice(0, 200)
      : '';
  const note =
    typeof candidate.note === 'string'
      ? candidate.note.trim().slice(0, 4000)
      : '';
  return {
    ...(referenceCode ? { referenceCode } : {}),
    ...(note ? { note } : {}),
  };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  try {
    const base = BACKEND_API_URL.replace(/\/+$/, '');
    const pgRes = await fetch(
      `${base}/esp-stores/product-lifecycle/${encodeURIComponent(slug)}`,
      { cache: 'no-store', signal: AbortSignal.timeout(3000) },
    );
    if (pgRes.ok) {
      const pgData = (await pgRes.json()) as {
        slug?: string;
        lifecycle?: ProductLifecycleData;
      };
      if (pgData?.lifecycle && Object.keys(pgData.lifecycle.entries || {}).length > 0) {
        return NextResponse.json({
          slug,
          lifecycle: pgData.lifecycle,
          source: 'postgresql',
        });
      }
      const fallback = readMap()[slug];
      if (!fallback || Object.keys(fallback.entries || {}).length === 0) {
        return NextResponse.json({
          slug,
          lifecycle: pgData?.lifecycle ?? { entries: {} },
          source: 'postgresql',
        });
      }
    }
  } catch {
    // Fallback to JSON map if backend is temporarily unreachable
  }
  const map = readMap();
  return NextResponse.json({
    slug,
    lifecycle: map[slug] ?? { entries: {} },
    source: 'json-fallback',
  });
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!slug) {
    return NextResponse.json({ error: 'Missing product slug' }, { status: 400 });
  }

  let body: { entries?: Record<string, unknown>; key?: string; entry?: unknown };
  try {
    body = (await req.json()) as {
      entries?: Record<string, unknown>;
      key?: string;
      entry?: unknown;
    };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const map = readMap();
  const existing: ProductLifecycleData = map[slug] ?? { entries: {} };
  const nextEntries: Record<string, ProductLifecycleEntry> = {
    ...(existing.entries || {}),
  };

  if (typeof body.key === 'string' && body.key.trim()) {
    const clean = sanitizeEntry(body.entry);
    if (!clean) {
      return NextResponse.json({ error: 'Invalid entry payload' }, { status: 400 });
    }
    nextEntries[body.key.trim()] = clean;
  } else if (body.entries && typeof body.entries === 'object') {
    for (const [k, v] of Object.entries(body.entries)) {
      const clean = sanitizeEntry(v);
      if (clean && k.trim()) {
        nextEntries[k.trim()] = clean;
      }
    }
  } else {
    return NextResponse.json(
      { error: 'Provide either { key, entry } or { entries }' },
      { status: 400 },
    );
  }

  const next: ProductLifecycleData = { entries: nextEntries };
  let source: 'postgresql' | 'json-fallback' = 'json-fallback';
  const authHeader = resolveAuthHeader(req);
  if (authHeader) {
    try {
      const base = BACKEND_API_URL.replace(/\/+$/, '');
      const pgRes = await fetch(
        `${base}/esp-stores/product-lifecycle/${encodeURIComponent(slug)}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: authHeader,
          },
          body: JSON.stringify({ entries: nextEntries }),
          signal: AbortSignal.timeout(4000),
        },
      );
      if (pgRes.ok) {
        source = 'postgresql';
      }
    } catch {
      // Mirror to JSON fallback below
    }
  }

  map[slug] = next;
  writeMap(map);

  return NextResponse.json({
    ok: true,
    slug,
    lifecycle: next,
    source,
  });
}
