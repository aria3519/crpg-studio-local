import { accountOfToken, BETA_DIR, SESSION_COOKIE, type Account } from './beta-accounts';
import { addLine, readText, writeText } from './store';
export { BETA_DIR };

// Public beta helpers (server only). middleware.ts tells visitors apart and sets x-crpg-pid.
export const EVENTS_FILE = `${BETA_DIR}/events.jsonl`;
// Each visitor turn as the play screen applied it (same shape as the dev .next/turn-records.jsonl, plus pid), for replays.
export const RECORDS_FILE = `${BETA_DIR}/turn-records.jsonl`;
export const isPublic = (req: Request) => req.headers.has('cf-connecting-ip');
export const visitorOf = (req: Request) => ({
  pid: req.headers.get('x-crpg-pid') || '', ip: req.headers.get('cf-connecting-ip') || '',
  country: req.headers.get('cf-ipcountry') || '', ua: (req.headers.get('user-agent') || '').slice(0, 200),
});

// The signed-in account (Kakao, later Google) behind the request's session cookie.
const cookieOf = (req: Request, name: string) => (req.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(name + '='))?.slice(name.length + 1);
// Looked up once a request (the GM route asks three times).
const seen = new WeakMap<Request, Promise<Account | undefined>>();
export const accountOf = (req: Request) => { let a = seen.get(req); if (!a) seen.set(req, a = accountOfToken(cookieOf(req, SESSION_COOKIE))); return a; };
export async function logEvent(req: Request, kind: 'visit' | 'turn' | 'feedback' | 'error', extra: Record<string, unknown> = {}) {
  await addLine(EVENTS_FILE, { at: new Date().toISOString(), kind, ...visitorOf(req), ...extra });
}

// A visitor-side failure (an AI route that threw, or the page reporting its own error) for the dashboard's bug list.
export async function logError(req: Request, where: string, error: unknown) {
  if (!isPublic(req)) return;
  await logEvent(req, 'error', { where, message: String(error instanceof Error ? error.message : error).slice(0, 500) }).catch(() => {});
}
// Caps per visitor on what the page may write (error reports, turn records), so no one can fill the disk.
// shortcut: counted in memory, reset on restart (on Workers, per server copy); fine at beta scale.
const written = new Map<string, number>();
export function underCap(req: Request, kind: string, cap: number) {
  const k = kind + ':' + visitorOf(req).pid, n = written.get(k) || 0;
  if (n >= cap) return false;
  written.set(k, n + 1);
  return true;
}
// The beta's day is Korea's: today's counts start over at 00:00 KST.
export const kstDay = (at = Date.now()) => new Date(at + 9 * 3600e3).toISOString().slice(0, 10);
// The whole beta's daily AI budget, a cost guard over everyone (each account has only its turns in all). It was also 400 calls
// an IP: five testers on one office IP shared it and were all stopped after 129 turns (a turn is 2-3 calls, not 1.5).
// Kept in the store by day (beta-data/calls/<day>.json): on Workers each request may run in another copy of the server.
// shortcut: read then written, so calls in the same instant can count once; it is a cost guard, a few over is fine.
export const CALLS_PER_DAY = 4000;
export async function aiAllowed(req: Request, count = true): Promise<boolean> {
  if (!isPublic(req)) return true;
  if (!await accountOf(req)) return false; // visitors play once signed in
  const key = `${BETA_DIR}/calls/${kstDay()}.json`, all = Number(await readText(key)) || 0;
  if (all >= CALLS_PER_DAY) { if (all === CALLS_PER_DAY) { await writeText(key, String(all + 1)); void logError(req, 'budget', `하루 전체 AI 호출 ${CALLS_PER_DAY}번을 모두 썼습니다`).catch(() => {}); } return false; }
  if (count) await writeText(key, String(all + 1));
  return true;
}
// Each signed-in account gets its limit of turns in all (DEFAULT_TURNS on sign-up). Seats are the accounts themselves
// (MAX_ACCOUNTS, checked when one is made). No daily cap: one count of turns in all (user 2026-11-30; two counters on screen read as odd).
// A call the game makes on its own after a turn (choices drawn again, a small roll's scene) is not the player's turn: 이현욱
// lost 69 of 200 turns to them (2026-11-20). The flag comes from the page, so only FREE_CALLS follow each counted turn free.
export const FREE_CALLS = 3;
// A turn is counted when its writing starts (stage 'write', the costly model), not at the bookkeeping after it: called on its
// own, the writing cost nothing and could be repeated without limit (audit 2026-11-23). The write leaves one free bookkeeping
// call ('fill') for its scene. The same action sent again right after its counted turn (a reload mid-scene, an error) is free
// once: when the server stops between a turn's writing and its bookkeeping (a deploy), the page sends that action again once
// the server is back, and it must still be the free resend (user 2026-12-03: a turn the server didn't finish is not spent).
// All of it is one record a player (beta-data/turns/<pid>.json), not memory: on Workers each request may run in another copy.
type TurnState = { used: number; action?: string; retried?: boolean; free?: number; fill?: boolean };
const turnKey = (pid: string) => `${BETA_DIR}/turns/${pid}.json`;
// Before T46 the counts were turns.json and last-turn.json for everyone; read once as the start of each player's record.
const legacy = async (pid: string): Promise<TurnState> => {
  const json = async (name: string) => { try { return JSON.parse(await readText(`${BETA_DIR}/${name}`) || '{}'); } catch { return {}; } };
  const last = (await json('last-turn.json'))[pid];
  return { used: (await json('turns.json'))[pid] || 0, ...(last ? { action: last.action, retried: last.retried } : {}) };
};
const turnState = async (pid: string): Promise<TurnState> => { const text = await readText(turnKey(pid)); if (text) try { return JSON.parse(text); } catch { /* rewritten below */ } return legacy(pid); };
export const turnsUsed = async (pid: string) => (await turnState(pid)).used || 0;
// Why a turn can't be played (the reply to send), or undefined when it can; counted when `count` (and not a free follow-up).
export async function turnBlock(req: Request, count = true, followUp = false, stage: 'write' | 'fill' | '' = '', action = '') {
  if (!isPublic(req)) return undefined;
  const acct = await accountOf(req);
  if (!acct) return LOGIN_REPLY;
  const pid = acct.pid, st = await turnState(pid), save = () => writeText(turnKey(pid), JSON.stringify(st));
  if ((st.used || 0) >= acct.limit) return TURNS_REPLY;
  if (stage === 'fill' && st.fill) { st.fill = false; await save(); return undefined; }
  const retry = count && stage === 'write' && !followUp && !!action && st.action === action && !st.retried;
  if (retry) { st.retried = true; st.fill = true; await save(); return undefined; }
  if (stage === 'write') st.fill = true;
  const free = count && followUp && (st.free || 0) > 0;
  if (free) st.free = st.free! - 1;
  else if (count) {
    if (!followUp) { st.free = FREE_CALLS; st.action = action; st.retried = false; }
    st.used = (st.used || 0) + 1;
  }
  if (stage === 'write' || free || count) await save();
  return undefined;
}
export const TURNS_REPLY = { error: `베타 체험 턴을 모두 사용했습니다. 참여해 주셔서 감사합니다! 오른쪽 위 '의견 보내기'로 소감을 남겨 주세요.` };
export const LOGIN_REPLY = { error: '로그인한 뒤에 플레이할 수 있습니다.' };
export const LIMIT_REPLY = { error: '오늘 베타 전체 이용량이 모두 찼습니다. 내일 다시 이어서 해 주세요.' };
