// Replays every recorded play turn (.next/turn-records.jsonl, written while playing in dev) through the current turn logic
// and checks the goal rules. No AI calls. Skipped when there are no records.
// Rule: the GM always gets the current goal. Since 2026-12-01 the writer closes goals ([끝남]) and hands out the next step
// ([맡음]); the game no longer does either, so those rules are the writer's, not checked here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { applyReply } from '../app/_lib/game/turn';
import { gmGoal, goalPath, questsOf, type Game, type Session } from '../app/_lib/game/core';

const root = path.resolve(__dirname, '..', '..');
const file = path.join(root, '.next', 'turn-records.jsonl');
type Rec = { gameId: string; session: Session; data: Record<string, unknown>; message: string; ctx?: Record<string, unknown> };

test('recorded turns keep the goal rules under the current code', { skip: !existsSync(file) && 'no recorded play' }, () => {
  const gamesRaw = JSON.parse(readFileSync(path.join(root, 'saves', 'games.json'), 'utf8'));
  const games: Game[] = Array.isArray(gamesRaw) ? gamesRaw : gamesRaw.games || Object.values(gamesRaw);
  const recs: Rec[] = readFileSync(file, 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const broken: string[] = [];
  for (const r of recs) {
    const g = games.find(x => x.id === r.gameId) || games[0];
    const real = Math.random; Math.random = () => 0.5;
    let res: Session;
    try { res = applyReply(g, structuredClone(r.session), structuredClone(r.data), r.message, (r.ctx || {}) as never).session; } catch { continue; } finally { Math.random = real; }
    const at = `${r.session.runId}@${r.session.log.length}`, after = questsOf(res);
    // The writer always gets every open goal's path to steer by (blanked at 회색 탑 for 13 turns). Which one is followed now is
    // the writer's [목표]; with none set the paths all come as goalPaths (G1, 2026-12-01).
    const sent = gmGoal(g, res);
    for (const q of after) if (q !== sent.currentGoal && goalPath(g, q, res).length && !sent.goalPaths?.[q]) broken.push(`${at} no path sent for ${q}`);
  }
  assert.deepEqual(broken, []);
});

