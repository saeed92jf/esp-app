import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { BACKEND_API_URL } from '@/lib/server/backend-config';
import { resolveEspUploadsDir } from '@/lib/server/esp-data-dir';
import {
  loadProductAssets,
  readAllProductAssets,
  resolveProductAssetDir,
  writeAllProductAssets,
} from '@/lib/server/product-assets-store';
import { AUTH_TOKEN_KEY } from '@/services/core/types';
import {
  getFileExtLower,
  isValidProductSlug,
  PRODUCT_ASSET_RULES,
} from '@/modules/products/utils/product-assets';
import type { ESPProductExtraMediaItem, ProductAssetKind } from '@/modules/products/types';

export const dynamic = 'force-dynamic';

const ADMIN_ROLES = new Set(['admin', 'super_admin', 'superadmin', 'owner']);
const NO_CACHE = { 'Cache-Control': 'no-store, max-age=0' };

function resolveBearerHeader(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) return authHeader;
  const cookieToken =
    req.cookies.get(AUTH_TOKEN_KEY)?.value ||
    req.cookies.get('esp_auth_token')?.value;
  return cookieToken ? `Bearer ${cookieToken}` : null;
}

async function verifyAdminRequest(req: NextRequest): Promise<
  { ok: true } | { ok: false; status: number; error: string }
> {
  const bearer = resolveBearerHeader(req);
  if (!bearer) {
    return { ok: false, status: 401, error: 'Authentication required' };
  }
  try {
    const res = await fetch(`${BACKEND_API_URL}/users/me`, {
      headers: {
        Authorization: bearer,
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      return { ok: false, status: 401, error: 'Invalid or expired authentication token' };
    }
    const me = (await res.json()) as { role?: string };
    const role = String(me?.role || '').toLowerCase();
    if (!ADMIN_ROLES.has(role)) {
      return { ok: false, status: 403, error: 'Admin permission required' };
    }
    return { ok: true };
  } catch {
    return { ok: false, status: 503, error: 'Unable to verify authentication' };
  }
}

function validateMagicBytes(buf: Buffer, ext: string): string | null {
  if (ext === '.glb') {
    if (buf.length < 12 || buf.subarray(0, 4).toString('ascii') !== 'glTF') {
      return 'Invalid GLB binary header';
    }
    return null;
  }
  if (ext === '.gltf') {
    try {
      const parsed = JSON.parse(buf.toString('utf-8')) as unknown;
      if (!parsed || typeof parsed !== 'object' || !('asset' in parsed)) {
        return 'Invalid GLTF JSON structure (missing asset header)';
      }
      return null;
    } catch {
      return 'Invalid GLTF JSON file';
    }
  }
  if (ext === '.mp4') {
    if (buf.length < 12 || buf.subarray(4, 8).toString('ascii') !== 'ftyp') {
      return 'Invalid MP4 container header';
    }
    return null;
  }
  if (ext === '.webm') {
    if (
      buf.length < 4 ||
      buf[0] !== 0x1a ||
      buf[1] !== 0x45 ||
      buf[2] !== 0xdf ||
      buf[3] !== 0xa3
    ) {
      return 'Invalid WEBM EBML header';
    }
    return null;
  }
  return 'Unsupported file format';
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!isValidProductSlug(slug)) {
    return NextResponse.json({ error: 'Invalid product slug' }, { status: 400, headers: NO_CACHE });
  }
  return NextResponse.json(
    { slug, assets: loadProductAssets(slug) },
    { headers: NO_CACHE },
  );
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!isValidProductSlug(slug)) {
    return NextResponse.json({ error: 'Invalid product slug' }, { status: 400, headers: NO_CACHE });
  }

  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status, headers: NO_CACHE });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid multipart form data' }, { status: 400, headers: NO_CACHE });
  }

  const rawKind = String(formData.get('kind') || '').trim();
  if (rawKind !== 'model3d' && rawKind !== 'video') {
    return NextResponse.json({ error: 'Invalid asset kind' }, { status: 400, headers: NO_CACHE });
  }
  const kind: ProductAssetKind = rawKind;
  const rule = PRODUCT_ASSET_RULES[kind];

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Missing file upload' }, { status: 400, headers: NO_CACHE });
  }

  const ext = getFileExtLower(file.name);
  if (!rule.extensions.includes(ext)) {
    return NextResponse.json(
      { error: `Unsupported extension. Allowed: ${rule.extensions.join(', ')}` },
      { status: 400, headers: NO_CACHE },
    );
  }
  if (file.size <= 0) {
    return NextResponse.json({ error: 'Uploaded file is empty' }, { status: 400, headers: NO_CACHE });
  }
  if (file.size > rule.maxBytes) {
    const maxMb = Math.round(rule.maxBytes / (1024 * 1024));
    return NextResponse.json(
      { error: `File exceeds maximum allowed size (${maxMb} MB)` },
      { status: 413, headers: NO_CACHE },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const magicErr = validateMagicBytes(buffer, ext);
  if (magicErr) {
    return NextResponse.json({ error: magicErr }, { status: 400, headers: NO_CACHE });
  }

  const rawTitle = String(formData.get('title') || '').trim();
  const baseName = file.name.slice(0, file.name.length - ext.length).trim();
  const title = (rawTitle || baseName || (kind === 'model3d' ? '3D Model' : 'Product Video')).slice(0, 120);

  const id = `${kind}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const storedFileName = `${id}${ext}`;
  const targetDir = resolveProductAssetDir(slug, kind);
  const rootDir = path.resolve(resolveEspUploadsDir());
  const fullPath = path.resolve(targetDir, storedFileName);
  if (!fullPath.startsWith(rootDir + path.sep)) {
    return NextResponse.json({ error: 'Invalid storage path' }, { status: 403, headers: NO_CACHE });
  }

  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(fullPath, buffer);

  const item: ESPProductExtraMediaItem = {
    id,
    kind,
    title,
    url: `/api/media/product-assets/${encodeURIComponent(slug)}/${kind}/${encodeURIComponent(storedFileName)}`,
    fileName: storedFileName,
    mimeType: rule.mimeByExt[ext] || file.type || 'application/octet-stream',
    sizeBytes: buffer.byteLength,
    uploadedAt: new Date().toISOString(),
  };

  const all = readAllProductAssets();
  const current = all[slug] ?? { models3d: [], videos: [] };
  if (kind === 'model3d') {
    current.models3d = [...current.models3d, item];
  } else {
    current.videos = [...current.videos, item];
  }
  all[slug] = current;
  writeAllProductAssets(all);

  return NextResponse.json(
    { ok: true, item, assets: current },
    { status: 201, headers: NO_CACHE },
  );
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!isValidProductSlug(slug)) {
    return NextResponse.json({ error: 'Invalid product slug' }, { status: 400, headers: NO_CACHE });
  }

  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status, headers: NO_CACHE });
  }

  let body: { id?: string; title?: string };
  try {
    body = (await req.json()) as { id?: string; title?: string };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400, headers: NO_CACHE });
  }
  const id = String(body.id || '').trim();
  const title = String(body.title || '').trim().slice(0, 120);
  if (!id || !title) {
    return NextResponse.json({ error: 'Both id and title are required' }, { status: 400, headers: NO_CACHE });
  }

  const all = readAllProductAssets();
  const current = all[slug];
  if (!current) {
    return NextResponse.json({ error: 'Asset not found' }, { status: 404, headers: NO_CACHE });
  }

  let updatedItem: ESPProductExtraMediaItem | null = null;
  current.models3d = current.models3d.map((it) => {
    if (it.id === id) {
      updatedItem = { ...it, title };
      return updatedItem;
    }
    return it;
  });
  current.videos = current.videos.map((it) => {
    if (it.id === id) {
      updatedItem = { ...it, title };
      return updatedItem;
    }
    return it;
  });

  if (!updatedItem) {
    return NextResponse.json({ error: 'Asset not found' }, { status: 404, headers: NO_CACHE });
  }

  all[slug] = current;
  writeAllProductAssets(all);
  return NextResponse.json({ ok: true, item: updatedItem, assets: current }, { headers: NO_CACHE });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!isValidProductSlug(slug)) {
    return NextResponse.json({ error: 'Invalid product slug' }, { status: 400, headers: NO_CACHE });
  }

  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status, headers: NO_CACHE });
  }

  let id = req.nextUrl.searchParams.get('id')?.trim() || '';
  if (!id) {
    try {
      const body = (await req.json()) as { id?: string };
      id = String(body.id || '').trim();
    } catch {
      // ignore
    }
  }
  if (!id) {
    return NextResponse.json({ error: 'Missing asset id' }, { status: 400, headers: NO_CACHE });
  }

  const all = readAllProductAssets();
  const current = all[slug];
  if (!current) {
    return NextResponse.json({ error: 'Asset not found' }, { status: 404, headers: NO_CACHE });
  }

  const target =
    current.models3d.find((it) => it.id === id) ||
    current.videos.find((it) => it.id === id);
  if (!target) {
    return NextResponse.json({ error: 'Asset not found' }, { status: 404, headers: NO_CACHE });
  }

  current.models3d = current.models3d.filter((it) => it.id !== id);
  current.videos = current.videos.filter((it) => it.id !== id);
  all[slug] = current;
  writeAllProductAssets(all);

  // Best-effort remove physical file safely inside uploads/product-assets/<slug>/
  try {
    const allowedRoot = path.resolve(resolveEspUploadsDir(), 'product-assets', slug);
    const fullPath = path.resolve(resolveProductAssetDir(slug, target.kind), path.basename(target.fileName));
    if (fullPath.startsWith(allowedRoot + path.sep) && fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  } catch {
    // ignore cleanup error after metadata removal
  }

  return NextResponse.json({ ok: true, assets: current }, { headers: NO_CACHE });
}
