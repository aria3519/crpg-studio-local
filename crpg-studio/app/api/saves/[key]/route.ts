import { NextResponse } from 'next/server';
import { accountOf, isPublic } from '../../../_lib/beta';
import { readText, removeKey, writeText } from '../../../_lib/store';
export const runtime = 'nodejs';
// Saves (games, play sessions) are kept as saves/<key>.json: on this PC in crpg-studio/saves/ (committed to git), on
// Cloudflare in the R2 bucket (store.ts).
const fileOf = (key: string) => (/^[\w-]+$/.test(key) ? `saves/${key}.json` : null);
type Ctx = { params: Promise<{ key: string }> };
// Through the tunnel a visitor touches only their own play save: signed in, keyed by their account (not by the browser cookie,
// which they can set), for a game that exists, and at most SAVE_LIMIT bytes as received (a chunked body has no content-length).
// Before, anyone could make session-<anything>-<cookie> files without end (audit 2026-11-23). The games list stays readable.
const SAVE_LIMIT = 2_000_000;
const idsOf = (text: string): string[] => { try { const g = JSON.parse(text); return (Array.isArray(g) ? g : g.games || Object.values(g)).map((x: string | { id?: string }) => typeof x === 'string' ? x : x?.id); } catch { return []; } };
// The ids kept apart (saves/game-ids.json, rewritten with games.json): games.json is ~25MB with its covers, and parsing it on
// every visitor save took a Worker's time and memory (128MB) on Cloudflare (T46).
const IDS = 'saves/game-ids.json';
const gameIds = async () => { const kept = await readText(IDS); if (kept) return idsOf(kept); const ids = idsOf(await readText('saves/games.json') || ''); if (ids.length) await writeText(IDS, JSON.stringify(ids)); return ids; };
async function visitorBlock(req: Request, key: string, write: boolean) {
  if (!isPublic(req)) return undefined;
  if (key === 'games' && !write) return undefined;
  const acct = await accountOf(req);
  if (!acct) return new NextResponse('Login required', { status: 401 });
  const game = new RegExp(`^session-([a-z0-9]+)-${acct.pid}$`).exec(key)?.[1];
  if (!game || !(await gameIds()).includes(game)) return new NextResponse('Forbidden', { status: 403 });
  return undefined;
}

export async function GET(request: Request, { params }: Ctx) {
  const key = (await params).key, file = fileOf(key);
  if (!file) return new NextResponse('bad key', { status: 400 });
  const blocked = await visitorBlock(request, key, false);
  if (blocked) return blocked;
  const text = await readText(file);
  return text === undefined ? new NextResponse('Not found', { status: 404 }) : new NextResponse(text, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

export async function PUT(request: Request, { params }: Ctx) {
  const key = (await params).key, file = fileOf(key);
  if (!file) return new NextResponse('bad key', { status: 400 });
  const blocked = await visitorBlock(request, key, true);
  if (blocked) return blocked;
  const text = await request.text();
  if (isPublic(request) && Buffer.byteLength(text) > SAVE_LIMIT) return new NextResponse('Too large', { status: 413 });
  let value: unknown;
  try { value = JSON.parse(text); } catch { return new NextResponse('bad json', { status: 400 }); }
  // Written whole (store.ts: a side file per write, renamed over the old one on disk). Indented for readable git diffs.
  await writeText(file, JSON.stringify(value, null, 1));
  if (key === 'games') await writeText(IDS, JSON.stringify(idsOf(text)));
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, { params }: Ctx) {
  const key = (await params).key, file = fileOf(key);
  if (!file) return new NextResponse('bad key', { status: 400 });
  const blocked = await visitorBlock(request, key, true);
  if (blocked) return blocked;
  await removeKey(file);
  return NextResponse.json({ ok: true });
}
