import { NextResponse } from 'next/server';
import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { cfEnv } from '../../_lib/store';

// A file under public/ as its address, for the Workers' static assets (T46): no files on disk there.
const assetRequest = (request: Request, file: string, method = 'GET') => {
  const rel = path.relative(path.join(process.cwd(), 'public'), file).split(path.sep).map(encodeURIComponent).join('/');
  return new Request(new URL('/' + rel, request.url), { method, headers: { 'if-none-match': request.headers.get('if-none-match') || '' } });
};
export async function assetExists(request: Request, file: string) {
  const assets = cfEnv()?.ASSETS;
  return assets ? (await assets.fetch(assetRequest(request, file, 'HEAD'))).ok : existsSync(file);
}

// Built-in images get replaced in place, so browsers revalidate every time (cheap 304s) instead of caching for a day.
export async function serveAsset(request: Request, file: string, contentType: string, missing = 'Not found') {
  const assets = cfEnv()?.ASSETS;
  if (assets) {
    const res = await assets.fetch(assetRequest(request, file));
    if (res.status !== 200 && res.status !== 304) return new NextResponse(missing, { status: 404 });
    const etag = res.headers.get('etag'), headers = { 'Content-Type': contentType, 'Cache-Control': 'no-cache', ...(etag ? { ETag: etag } : {}) };
    return new NextResponse(res.status === 304 ? null : res.body, { status: res.status, headers });
  }
  try {
    const info = await stat(file);
    const etag = `"${info.size.toString(36)}-${Math.floor(info.mtimeMs).toString(36)}"`;
    const headers = { 'Content-Type': contentType, 'Cache-Control': 'no-cache', ETag: etag };
    if (request.headers.get('if-none-match') === etag) return new NextResponse(null, { status: 304, headers });
    return new NextResponse(new Uint8Array(await readFile(file)), { headers });
  } catch {
    return new NextResponse(missing, { status: 404 });
  }
}
