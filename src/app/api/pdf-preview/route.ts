import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { resolveEspUploadsDir } from '@/lib/server/esp-data-dir';
import { loadEspDocuments } from '@/lib/server/product-catalog-store';

/**
 * Serves PDF bytes as JSON base64 so browser download managers (e.g. IDM)
 * NEVER hijack in-app PDF previews.
 */
export async function GET(req: NextRequest) {
  const docId = req.nextUrl.searchParams.get('id')?.trim();
  if (!docId) {
    return NextResponse.json({ error: 'Missing document id' }, { status: 400 });
  }

  const doc = loadEspDocuments().find((d) => d.id === docId);
  if (!doc || !doc.localUrl) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  const rel = doc.localUrl.replace(/^\/+/, '').replace(/^api\/media\//, '');
  const roots = [
    resolveEspUploadsDir(),
    'D:\\ESP_DATA\\live\\uploads',
    '/data/uploads',
    '\\\\S-jalilipc\\ESP_DATA\\live\\uploads',
  ];

  let filePath: string | null = null;
  for (const root of roots) {
    const resolvedRoot = path.resolve(root);
    const candidate = path.resolve(resolvedRoot, rel);
    if (!candidate.startsWith(resolvedRoot + path.sep)) continue;
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        filePath = candidate;
        break;
      }
    } catch {}
  }

  if (!filePath) {
    return NextResponse.json({ error: 'File missing' }, { status: 404 });
  }

  const buffer = fs.readFileSync(filePath);
  return NextResponse.json(
    {
      id: doc.id,
      title: doc.title,
      size: buffer.length,
      data: buffer.toString('base64'),
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'private, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    },
  );
}
