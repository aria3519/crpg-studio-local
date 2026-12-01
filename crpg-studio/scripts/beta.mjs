// Public beta: production build in .next-beta, served on port 3001 (the tunnel points here). `npm run beta` stops the
// server on 3001, builds, then serves; `npm run beta:start` serves the last build.
// The old server is stopped before the build (user 2026-12-01): left running, it served .next-beta while the build rewrote
// it, and the beta's screen broke until it was restarted.
import { spawnSync } from 'node:child_process';
const env = { ...process.env, NEXT_DIST_DIR: '.next-beta' };
const run = args => { const r = spawnSync('npx', ['next', ...args], { stdio: 'inherit', env, shell: true }); if (r.status) process.exit(r.status); };
const stopPort = port => {
  const ps = `Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { Stop-Process -Id $_ -Force; "stopped $_" }`;
  const r = process.platform === 'win32' ? spawnSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8' }) : spawnSync('sh', ['-c', `lsof -ti tcp:${port} -sTCP:LISTEN | xargs -r kill`], { encoding: 'utf8' });
  if (r.stdout?.trim()) console.log(`포트 ${port}의 이전 베타 서버를 껐습니다 (${r.stdout.trim().replace(/\s+/g, ', ')})`);
};
stopPort(3001);
if (process.argv[2] !== 'start') run(['build']);
run(['start', '-p', '3001']);
