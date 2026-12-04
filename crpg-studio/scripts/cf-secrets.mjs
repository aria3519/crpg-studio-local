// Hands the server's keys from .env.local to the Cloudflare Worker as secrets (T46), so they are never in wrangler.jsonc or git.
// `npm run cf:secrets`. Run again after a key changes.
import { readFileSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
const env = Object.fromEntries(readFileSync('.env.local', 'utf8').split(/\r?\n/).flatMap(l => { const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(l); return m && m[2] ? [[m[1], m[2].replace(/^(['"])(.*)\1$/, '$2')]] : []; }));
const dir = mkdtempSync(path.join(tmpdir(), 'cf-secrets-')), file = path.join(dir, 'secrets.json');
try {
  writeFileSync(file, JSON.stringify(env));
  execSync(`npx wrangler secret bulk "${file}"`, { stdio: 'inherit' });
  console.log('넣은 비밀값:', Object.keys(env).join(', '));
} finally { rmSync(dir, { recursive: true, force: true }); }
