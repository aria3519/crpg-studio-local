// Copies the beta's data from this PC to the R2 bucket (T46): saves/*.json and beta-data/ (accounts, turn counts, events).
// The old turn records (beta-data/turn-records.jsonl, ~374MB) stay here (user 2026-12-04). Run once, right before the address
// moves to Cloudflare: what visitors play on this PC after it is not copied. `npm run cf:upload` (add --local for wrangler dev).
import { readdirSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
const where = process.argv.includes('--local') ? '--local' : '--remote', BUCKET = 'crpg-studio';
const files = [
  ...readdirSync('saves').filter(f => f.endsWith('.json')).map(f => `saves/${f}`),
  ...['accounts.json', 'turns.json', 'last-turn.json', 'feedback-read.json', 'events.jsonl'].map(f => `beta-data/${f}`).filter(existsSync),
];
for (const f of files) {
  execSync(`npx wrangler r2 object put "${BUCKET}/${f}" --file "${f}" ${where}`, { stdio: ['ignore', 'ignore', 'inherit'] });
  console.log('올림', f);
}
console.log(`${files.length}개 파일을 ${where === '--local' ? '로컬' : 'Cloudflare'} R2 ${BUCKET}에 올렸습니다.`);
