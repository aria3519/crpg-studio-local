import { NextResponse } from 'next/server';
import { BETA_DIR, EVENTS_FILE, RECORDS_FILE, turnsUsed } from '../../../_lib/beta';
import { cfEnv, listKeys, readLines, readText, writeText } from '../../../_lib/store';
import { adminBlock } from '../../../_lib/admin-access';
import { betaReport, type BetaEvent, type TurnRecord, type VisitorSave } from '../../../_lib/beta-report';
import { listAccounts, MAX_ACCOUNTS, updateAccount } from '../../../_lib/beta-accounts';
export const runtime = 'nodejs';

// Local, or on Cloudflare through Access (admin-access.ts: only the emails added there). GET: the dashboard report, or one visitor's whole save
// (?save=<game>-<pid>). POST { read: id, value }: mark a feedback read or unread; POST { account: id, addTurns?, disabled? }:
// give an account more turns, or switch it off (signs it out) and on.
const READ_FILE = `${BETA_DIR}/feedback-read.json`;
const SAVE_FILE = /^saves\/session-([a-z0-9]+)-([a-z0-9]{12})\.json$/;
const readIds = async () => new Set<string>(JSON.parse(await readText(READ_FILE) || '[]'));
// Turn records read for the stuck list: all of them on this PC; on Cloudflare the newest RECORDS_ON_CF (a Worker has 128MB,
// a record is ~55KB). shortcut: older stretches drop off the list; keep a running summary if that matters.
const RECORDS_ON_CF = 400;
const json = (data: unknown) => NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });

export async function GET(request: Request) {
  const shut = await adminBlock(request);
  if (shut) return shut;
  const one = new URL(request.url).searchParams.get('save');
  if (one) {
    if (!/^[a-z0-9]+-[a-z0-9]{12}$/.test(one)) return new NextResponse('bad key', { status: 400 });
    const text = await readText(`saves/session-${one}.json`) || '';
    return text ? new NextResponse(text, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }) : new NextResponse('Not found', { status: 404 });
  }
  const events: BetaEvent[] = (await readLines<BetaEvent>(EVENTS_FILE))
    .filter(e => !e.ua?.startsWith('curl/')); // address checks from this machine, not visitors
  const games: { id: string; name: string }[] & Parameters<typeof betaReport>[2] = JSON.parse(await readText('saves/games.json') || '[]');
  const visitorSaves: VisitorSave[] = [];
  for (const f of await listKeys('saves/')) {
    const m = SAVE_FILE.exec(f);
    if (!m) continue;
    try { visitorSaves.push({ gameId: m[1], pid: m[2], session: JSON.parse(await readText(f) || '') }); } catch { /* a save mid-write is read next time */ }
  }
  // Seats are signed-in accounts, not visitors (bots visit too); each comes with how it signed in and its name.
  const members = await Promise.all((await listAccounts()).map(async a => ({ pid: a.pid, id: a.id, memo: a.memo || '', created: a.created, limit: a.limit, used: await turnsUsed(a.pid), disabled: !!a.disabled })));
  // Every recorded turn, for where the story stood still (a save shows only where it is now).
  // shortcut: on this PC reads the whole file on each load; keep a running summary if it grows past ~500MB.
  const records = await readLines<TurnRecord>(RECORDS_FILE, cfEnv() ? RECORDS_ON_CF : Infinity);
  // The team's test accounts (이현욱 kakao, Kwon min jae kakao, Howard Lee google), left out of the turn total.
  // shortcut: listed by hand; move to a flag on the account if the list keeps changing.
  const testers = new Set(['415b179bbe0a', '9bd7778b7585', 'f5e86f6b9de5']);
  return json({ ...betaReport(events, visitorSaves, games, await readIds(), Date.now(), records), members, maxAccounts: MAX_ACCOUNTS,
    // Turns without the team's test accounts, which played far more than anyone (user 2026-12-08).
    realTurns: events.filter(e => e.kind === 'turn' && !testers.has(e.pid)).length });
}

export async function POST(request: Request) {
  const shut = await adminBlock(request);
  if (shut) return shut;
  const body = await request.json().catch(() => ({}));
  if (typeof body.account === 'string') {
    const acct = (await listAccounts()).find(a => a.id === body.account);
    if (!acct) return new NextResponse('없는 계정입니다.', { status: 404 });
    const add = Number(body.addTurns);
    const err = await updateAccount(acct.id, { ...(Number.isFinite(add) && add ? { limit: acct.limit + add } : {}), ...(typeof body.disabled === 'boolean' ? { disabled: body.disabled } : {}) });
    return err ? new NextResponse(err, { status: 400 }) : json({ ok: true });
  }
  if (typeof body.read !== 'string') return new NextResponse('bad request', { status: 400 });
  const ids = await readIds();
  if (body.value === false) ids.delete(body.read); else ids.add(body.read);
  await writeText(READ_FILE, JSON.stringify([...ids]));
  return json({ ok: true });
}
