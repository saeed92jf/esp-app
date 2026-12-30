import { NextRequest, NextResponse } from 'next/server';
import { BACKEND_API_URL } from '@/lib/server/backend-config';
import { loadProductAssets } from '@/lib/server/product-assets-store';
import { loadEspProducts } from '@/lib/server/product-catalog-store';
import { AUTH_TOKEN_KEY } from '@/services/core/types';
import {
  getFileExtLower,
  isValidProductSlug,
  PRODUCT_ASSET_RULES,
} from '@/modules/products/utils/product-assets';
import type { ProductAssetKind } from '@/modules/products/types';

export const dynamic = 'force-dynamic';

const NO_CACHE = { 'Cache-Control': 'no-store, max-age=0' };

function resolveBearerHeader(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) return authHeader;
  const cookieToken =
    req.cookies.get(AUTH_TOKEN_KEY)?.value ||
    req.cookies.get('esp_auth_token')?.value;
  return cookieToken ? `Bearer ${cookieToken}` : null;
}

function resolveProductGalleryCategorySlug(slug: string): string {
  try {
    const products = loadEspProducts();
    const product = products.find((p) => p.slug === slug);
    if (product) {
      return (
        product.gallerySubTypeId ||
        product.galleryTypeId ||
        product.galleryCategoryId ||
        product.galleryFieldId ||
        'miscellaneous'
      );
    }
  } catch {
    // ignore
  }
  return 'miscellaneous';
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!isValidProductSlug(slug)) {
    return NextResponse.json({ error: 'Invalid product slug' }, { status: 400, headers: NO_CACHE });
  }
  const assets = await loadProductAssets(slug);
  return NextResponse.json({ slug, assets }, { headers: NO_CACHE });
}

/**
 * Uploads a 3D model or video directly into the Central Gallery (`project_gallery.db`)
 * with `scope="product"`, `product_slug=<slug>`, and `show_in_carousel=true` so Products
 * and Gallery share ONE single source of truth.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!isValidProductSlug(slug)) {
    return NextResponse.json({ error: 'Invalid product slug' }, { status: 400, headers: NO_CACHE });
  }

  const bearer = resolveBearerHeader(req);
  if (!bearer) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401, headers: NO_CACHE });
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
  if (file.size <= 0 || file.size > rule.maxBytes) {
    const maxMb = Math.round(rule.maxBytes / (1024 * 1024));
    return NextResponse.json(
      { error: file.size <= 0 ? 'Uploaded file is empty' : `File exceeds maximum size (${maxMb} MB)` },
      { status: file.size <= 0 ? 400 : 413, headers: NO_CACHE },
    );
  }

  const rawTitle = String(formData.get('title') || '').trim();
  const baseName = file.name.slice(0, file.name.length - ext.length).trim();
  const title = (rawTitle || baseName || (kind === 'model3d' ? '3D Model' : 'Product Video')).slice(0, 120);
  const categorySlug = resolveProductGalleryCategorySlug(slug);

  const forwardForm = new FormData();
  forwardForm.append('scope', 'product');
  forwardForm.append('category_id', categorySlug);
  forwardForm.append('title', title);
  forwardForm.append('product_slug', slug);
  forwardForm.append('show_in_carousel', 'true');
  forwardForm.append('tags', kind === 'model3d' ? '3d-model' : 'product-video');
  forwardForm.append('files', file, file.name);

  try {
    const upstream = await fetch(`${BACKEND_API_URL}/projects/gallery/photos/upload`, {
      method: 'POST',
      headers: { Authorization: bearer },
      body: forwardForm,
      signal: AbortSignal.timeout(120000),
    });

    if (!upstream.ok) {
      const errBody = await upstream.text();
      let detail = `Upload failed (${upstream.status})`;
      try {
        const parsed = JSON.parse(errBody) as { detail?: string; error?: string };
        detail = parsed.detail || parsed.error || detail;
      } catch {}
      return NextResponse.json({ error: detail }, { status: upstream.status, headers: NO_CACHE });
    }

    const uploaded = (await upstream.json()) as Array<{ id: string }>;
    const assets = await loadProductAssets(slug);
    const createdId = uploaded?.[0]?.id;
    const item =
      assets.models3d.find((it) => it.id === createdId) ||
      assets.videos.find((it) => it.id === createdId) ||
      null;

    return NextResponse.json({ ok: true, item, assets }, { status: 201, headers: NO_CACHE });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gallery upload error' },
      { status: 502, headers: NO_CACHE },
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!isValidProductSlug(slug)) {
    return NextResponse.json({ error: 'Invalid product slug' }, { status: 400, headers: NO_CACHE });
  }
  const bearer = resolveBearerHeader(req);
  if (!bearer) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401, headers: NO_CACHE });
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

  const upstream = await fetch(
    `${BACKEND_API_URL}/projects/gallery/photos/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: bearer,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title }),
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!upstream.ok) {
    return NextResponse.json(
      { error: `Failed to update asset (${upstream.status})` },
      { status: upstream.status, headers: NO_CACHE },
    );
  }

  const assets = await loadProductAssets(slug);
  return NextResponse.json({ ok: true, assets }, { headers: NO_CACHE });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!isValidProductSlug(slug)) {
    return NextResponse.json({ error: 'Invalid product slug' }, { status: 400, headers: NO_CACHE });
  }
  const bearer = resolveBearerHeader(req);
  if (!bearer) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401, headers: NO_CACHE });
  }

  let id = req.nextUrl.searchParams.get('id')?.trim() || '';
  if (!id) {
    try {
      const body = (await req.json()) as { id?: string };
      id = String(body.id || '').trim();
    } catch {}
  }
  if (!id) {
    return NextResponse.json({ error: 'Missing asset id' }, { status: 400, headers: NO_CACHE });
  }

  const upstream = await fetch(
    `${BACKEND_API_URL}/projects/gallery/photos/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: { Authorization: bearer },
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!upstream.ok && upstream.status !== 204) {
    return NextResponse.json(
      { error: `Failed to delete asset (${upstream.status})` },
      { status: upstream.status, headers: NO_CACHE },
    );
  }

  const assets = await loadProductAssets(slug);
  return NextResponse.json({ ok: true, assets }, { headers: NO_CACHE });
}
