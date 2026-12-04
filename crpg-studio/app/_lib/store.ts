import { appendFile, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Where the server keeps its data (server only). On this PC (npm run dev, npm run beta) files under crpg-studio/, as before;
// on Cloudflare Workers (T46, user 2026-12-04) the R2 bucket bound as STORE, with the same keys ('saves/games.json').
type R2Object = { text(): Promise<string> };
type R2List = { objects: { key: string }[]; truncated: boolean; cursor?: string };
type R2Bucket = { get(k: string): Promise<R2Object | null>; put(k: string, v: string): Promise<unknown>; delete(k: string): Promise<void>; list(o: { prefix: string; cursor?: string; delimiter?: string }): Promise<R2List> };
type CfEnv = { STORE?: R2Bucket; ASSETS?: { fetch(req: Request): Promise<Response> } };
// The env OpenNext hands each request on Workers (see @opennextjs/cloudflare getCloudflareContext); undefined on Node.
export const cfEnv = (): CfEnv | undefined => (globalThis as Record<symbol, { env?: CfEnv } | undefined>)[Symbol.for('__cloudflare-context__')]?.env;
const bucket = () => cfEnv()?.STORE;
const fileOf = (key: string) => path.resolve(process.cwd(), key);

export async function readText(key: string): Promise<string | undefined> {
  const b = bucket();
  if (b) return (await b.get(key))?.text();
  return readFile(fileOf(key), 'utf8').catch(() => undefined);
}
// Written whole: a side file renamed over the old one on disk, so a crash mid-write never leaves half a file.
export async function writeText(key: string, text: string) {
  const b = bucket();
  if (b) { await b.put(key, text); return; }
  const file = fileOf(key), tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(tmp, text, 'utf8');
  await rename(tmp, file);
}
export async function removeKey(key: string) {
  const b = bucket();
  if (b) await b.delete(key); else await rm(fileOf(key), { force: true });
}
// The keys right under a folder ('saves/'), files only.
export async function listKeys(dir: string): Promise<string[]> {
  const b = bucket();
  if (!b) return (await readdir(fileOf(dir), { withFileTypes: true }).catch(() => [])).filter(e => e.isFile()).map(e => dir + e.name);
  const keys: string[] = [];
  let cursor: string | undefined;
  do { const r = await b.list({ prefix: dir, delimiter: '/', cursor }); keys.push(...r.objects.map(o => o.key)); cursor = r.truncated ? r.cursor : undefined; } while (cursor);
  return keys;
}
// A log of JSON lines: appended to the .jsonl file on disk; on R2, which can't append, one object a line under '<key>/'
// (time-ordered names), after the old whole file if one was uploaded.
export async function addLine(key: string, value: unknown) {
  const b = bucket(), line = JSON.stringify(value);
  if (b) { await b.put(`${key}/${new Date().toISOString()}-${Math.random().toString(36).slice(2, 8)}.json`, line); return; }
  await mkdir(path.dirname(fileOf(key)), { recursive: true });
  await appendFile(fileOf(key), line + '\n');
}
// The log's entries, oldest first; `last` keeps only the newest ones (and skips the old whole file on R2).
export async function readLines<T>(key: string, last = Infinity): Promise<T[]> {
  const parse = (l: string) => { try { return l ? [JSON.parse(l) as T] : []; } catch { return []; } };
  const b = bucket();
  if (!b) { const all = (await readText(key) || '').split('\n').flatMap(parse); return last < all.length ? all.slice(-last) : all; }
  const keys = (await listKeys(key + '/')).sort().slice(-Math.min(last, 1e6));
  const old = last === Infinity ? (await readText(key) || '').split('\n').flatMap(parse) : [];
  const lines: T[] = [];
  for (let i = 0; i < keys.length; i += 50) lines.push(...(await Promise.all(keys.slice(i, i + 50).map(k => readText(k)))).flatMap(t => parse(t || '')));
  return [...old, ...lines];
}
