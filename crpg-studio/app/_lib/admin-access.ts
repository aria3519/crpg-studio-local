// Who may open /admin through the public address (T46, user 2026-12-04): Cloudflare Access stands in front of /admin and
// /api/beta/admin and lets in only the emails added in the Zero Trust dashboard. It hands each request a signed token
// (Cf-Access-Jwt-Assertion); checked here too, since the Worker is also reachable without Access (its workers.dev address).
// Not configured (CF_ACCESS_TEAM, CF_ACCESS_AUD unset), the public side stays shut as before. Locally it is always open.
// Edge-safe (middleware.ts imports it): WebCrypto only.
type Jwk = JsonWebKey & { kid?: string };
let keys: { at: number; list: Jwk[] } | undefined;
const b64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
const certs = async (team: string, fresh = false) => {
  if (!fresh && keys && Date.now() - keys.at < 3600e3) return keys.list;
  const r = await fetch(`https://${team}.cloudflareaccess.com/cdn-cgi/access/certs`);
  keys = { at: Date.now(), list: ((await r.json()) as { keys: Jwk[] }).keys || [] };
  return keys.list;
};
export async function accessEmail(token: string | null, team = process.env.CF_ACCESS_TEAM, aud = process.env.CF_ACCESS_AUD): Promise<string | undefined> {
  if (!token || !team || !aud) return undefined;
  const [h, p, sig] = token.split('.');
  if (!h || !p || !sig) return undefined;
  try {
    const head = JSON.parse(new TextDecoder().decode(b64(h))), body = JSON.parse(new TextDecoder().decode(b64(p)));
    if (head.alg !== 'RS256') return undefined;
    let jwk = (await certs(team)).find(k => k.kid === head.kid);
    if (!jwk) jwk = (await certs(team, true)).find(k => k.kid === head.kid); // keys rotate
    if (!jwk) return undefined;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(sig), new TextEncoder().encode(`${h}.${p}`));
    const auds = Array.isArray(body.aud) ? body.aud : [body.aud];
    if (!ok || !auds.includes(aud) || !(body.exp * 1000 > Date.now()) || body.iss !== `https://${team}.cloudflareaccess.com`) return undefined;
    return String(body.email || 'service');
  } catch { return undefined; }
}
// Undefined when the request may use the admin side; otherwise the reply (a plain 404, as if there were no admin).
export async function adminBlock(req: Request): Promise<Response | undefined> {
  if (!req.headers.has('cf-connecting-ip')) return undefined;
  return await accessEmail(req.headers.get('cf-access-jwt-assertion')) ? undefined : new Response('Not found', { status: 404 });
}
