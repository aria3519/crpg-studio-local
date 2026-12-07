// Replays GM replies through the turn logic (app/_lib/game/turn.ts) without calling any AI, so it costs nothing.
// Each case in tests/fixtures/turns.jsonl is { name, gameId, session, data, message, ctx }: real turns recorded while
// playing (npm run test:keep) or hand-written ones. The result is checked against basic rules and against the result
// saved last time (tests/fixtures/turns.expected.json); `npm run test:update` accepts the current results as the new baseline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { applyReply, type TurnContext } from '../app/_lib/game/turn';
import { makeSession, joinedCompanions, sealCut, bossWaits, registerFor, type Register, NPC_LOOKS, withRealm, withSettled, renamePlaces, metNames, foundHere, routeFor, bestGear, growStats, heroFits, relationOf, spendStat, growthFields, playerPower, fightOdds, foeCombat, gmGoal, storyStatus, preparedGoal, offerableJobs, currentGoalOf, guideOf, personalStories, joinTemp, playerActs, dismissTemps, maxHpOf, refitHp, storyFoes, writerFoes, storyProgress, withStory, finalBoss, finaleQuest, bossPlace, foeLevel, defaultMapGenre, npcWhereabouts, goalPath, mapRoute, reachablePins, asideClue, questWeight, applyQuests, questsOf, checkDc, impactOf, fightEdge, storyFights, sellJunk, junkOf, rollOutcome, type Game, type Session, chaptersOpen, promptUpToAct, regionQuestsOf, bossOpen, storyPointsOf, alikeQuest, gritOf, maxManaOf, autoBattleStep, finisherOf, defeatCost, passedBy, joinNeed, withXp, beatNamed, blankQuote, searchHere, bossShort, bossReady, questStakes } from '../app/_lib/game/core';
import { knownName } from '../app/api/gm/_lib/speech';
import { takeSettled, splitTail } from '../app/api/gm/_lib/parse';
import { alignEngineRules, DEATH_RULE } from '../app/_lib/engine-rules';
import { readWritten } from '../app/api/gm/_lib/parse';
import { goldOf } from '../app/api/gm/_lib/checks';
import { foesOf, findFoe, pickEncounter } from '../app/_lib/monsters';
import { mainChain, MAIN_PROLOGUES } from '../app/_lib/prologues';
import { REGION_QUESTS } from '../app/_lib/regional-quests';
import { levelForTier, storyLevel, gainXp } from '../app/_lib/progression';

const root = path.join(__dirname, '..', '..');
const fixtures = path.join(root, 'tests', 'fixtures', 'turns.jsonl');
const expectedFile = path.join(root, 'tests', 'fixtures', 'turns.expected.json');
type Turn = { name: string; gameId: string; session: Session; data: Record<string, unknown>; message: string; ctx?: TurnContext };

const turns: Turn[] = existsSync(fixtures) ? readFileSync(fixtures, 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(renamePlaces(l))) : [];
// The knight game the fixtures were played in, without its pictures (saves/ is local play, not in the repo). Renamed as the
// play screen loads a game (renamePlaces).
const gamesRaw = JSON.parse(renamePlaces(readFileSync(path.join(root, 'tests', 'fixtures', 'game.json'), 'utf8')));
const games: Game[] = Array.isArray(gamesRaw) ? gamesRaw : gamesRaw.games || Object.values(gamesRaw);
const gameOf = (id: string) => games.find(g => g?.id === id) || games[0];

// Item grades, gear names and encounters roll dice; a fixed seed makes every run the same.
const seeded = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const run = (t: Turn) => {
  const real = Math.random; Math.random = seeded(7);
  try { return applyReply(gameOf(t.gameId), structuredClone(t.session), structuredClone(t.data), t.message, t.ctx || {}); } finally { Math.random = real; }
};
// What a turn changed, without generated ids.
const view = (t: Turn, r: ReturnType<typeof applyReply>) => ({
  newLog: r.session.log.slice(t.session.log.length), hp: r.session.hp, gold: r.session.characterGold, reputation: r.session.reputation,
  quests: r.session.quests, inventory: r.session.inventory, level: r.session.level, xp: r.session.xp, threat: r.session.threat || null,
  people: (r.session.relationships || []).map(p => `${p.name} ${p.relation} ${p.affection}`), sceneNpcs: r.session.sceneNpcs, choices: r.session.suggestedActions,
  talkPurpose: r.session.talkPurpose || null, notice: r.notice || null, repBurst: r.repBurst || null, questClear: r.questClear || null, levelBurst: r.levelBurst || null, major: r.major,
});

const update = process.env.UPDATE_TURNS === '1';
const expected: Record<string, unknown> = existsSync(expectedFile) && !update ? JSON.parse(readFileSync(expectedFile, 'utf8')) : {};
const fresh: Record<string, unknown> = {};

test('turn fixtures exist', () => assert.ok(turns.length > 0, 'tests/fixtures/turns.jsonl has no turns'));
for (const t of turns) test(t.name, () => {
  const r = run(t), s = r.session, game = gameOf(t.gameId);
  // Rules that hold for every turn.
  assert.ok(s.hp >= 0 && s.hp <= maxHpOf(game, s), `HP ${s.hp} out of range`);
  assert.ok((s.characterGold ?? 0) >= 0, `gold ${s.characterGold} below zero`);
  assert.ok(s.log.length > t.session.log.length || t.session.mode === 'talk', 'the turn added nothing to the log');
  assert.ok((s.suggestedActions || []).length <= 4, 'more than four choices');
  assert.equal(new Set(s.quests || []).size, (s.quests || []).length, 'a goal is listed twice');
  // Same result as last time.
  const v = JSON.parse(JSON.stringify(view(t, r)));
  fresh[t.name] = v;
  if (!update && t.name in expected) assert.deepEqual(v, expected[t.name], `result changed for "${t.name}" (npm run test:update accepts it)`);
});
test('baseline saved', () => {
  if (update || Object.keys(fresh).some(k => !(k in expected))) writeFileSync(expectedFile, JSON.stringify({ ...expected, ...fresh }, null, 1) + '\n');
});

// Story people have a place before the writer meets them (에드리아 turned up at 변경백가 영지 with nowhere set).
test('whereabouts come from the story data', () => {
  const g = { ...games[0], wizardMain: '잿빛 문장의 기사' } as Game;
  const at = npcWhereabouts(g, { log: [] } as unknown as Session);
  assert.equal(at['에드리아 하르트'], '북문 초소');
  // A step that has someone act on the spot calls them there: the cart is handed to 오틸리에 at 사레타, not at 상인 주거지
  // where she lives (the arrival scene had no one to hand it to, and her line was lost, 4th test 2026-11-27).
  const cart = { quests: ['기사단의 세금 마차를 사레타까지 호송하기'], delivered: [goalPath(g, '기사단의 세금 마차를 사레타까지 호송하기')[0].split(' → ')[1]], log: ['시스템: 새 목표 — 기사단의 세금 마차를 사레타까지 호송하기'] } as unknown as Session;
  // The step's place holds her until the writer puts her elsewhere (G51, as before ab2bf8a).
  assert.equal(npcWhereabouts(g, cart)['오틸리에 마른'], '사레타');
  assert.equal(at['오틸리에 마른'], '상인 주거지');
  // Where someone was last seen holds (6th playtest: 에드리아, met in a talk at 7번 부두, went back home in the choices).
  assert.equal(npcWhereabouts(g, { log: [], scenePlace: '사레타', npcSeen: { '에드리아 하르트': '7번 부두' } } as unknown as Session)['에드리아 하르트'], '7번 부두');
  // Once the hero has left that city she is back home with her jobs (Howard Lee 2026-12-05: 트롤 의뢰 gone from 레븐홀트).
  assert.equal(npcWhereabouts(g, { log: [], scenePlace: '북문 초소', npcSeen: { '에드리아 하르트': '7번 부두' } } as unknown as Session)['에드리아 하르트'], '북문 초소');
  const t0 = turns[0], pin = (g.maps || []).flatMap(m => m.pins.map(p => ({ mapId: m.id, pinId: p.id, name: p.name }))).find(p => p.name === '사레타')!;
  const talk: Session = { ...structuredClone(t0.session), mode: 'talk', talkNpc: '에드리아 하르트', mapId: pin.mapId, pinId: pin.pinId, scenePlace: '7번 부두' };
  const after = applyReply(g, talk, { line: '사레타에 왔습니다.', choices: [] }, '대화-나: 오셨군요').session;
  assert.equal(after.npcSeen?.['에드리아 하르트'], '7번 부두', 'a talk partner is seen where the talk is');
});

// The world's story opens by progress made anywhere, not only along the main story (user 2026-11-20): 100% by side stories
// left the writer on chapter 1 when the final boss came, and the chapter-2 region story never opened.
test('story chapters open by progress or by the main story, whichever is further', () => {
  const g = { ...games[0], wizardMain: '잿빛 문장의 기사' } as Game, at = (pts: number) => ({ log: [], storyPoints: pts } as unknown as Session);
  assert.deepEqual([0, 9, 18, 27, 36].map(p => chaptersOpen(g, at(p))), [0, 1, 2, 3, 4]);
  const sanctum = regionQuestsOf(g).find(r => r.id === 'w-abyss-sanctum')!;
  const lines = (n: number) => promptUpToAct(g.prompt || '', n).split('\n').filter(l => /^\s*-\s*\d막/.test(l) && !l.endsWith('진행 중.')).length;
  assert.equal(lines(chaptersOpen(g, at(36))), 4, 'at 100% the writer sees the whole story');
  // Along the main story a chapter opens when its last step is done, well before its quarter of progress (6 points = 17%).
  const ch1 = { log: ['시스템: 목표 완료 — 그림우드의 다이어울프 우두머리를 토벌하고 기사단 서약하기'], storyPoints: 6 } as unknown as Session;
  assert.equal(chaptersOpen(g, ch1), 1);
});

// A region story's and the world's first goal's prepared path reach the writer; a made-up goal has none until the director draws it.
test('goal path comes from region stories and the first goal', () => {
  const g = { ...games[0], wizardMain: '잿빛 문장의 기사' } as Game;
  assert.ok(goalPath(g, '침몰한 금고선').length > 0);
  assert.equal(goalPath(g, '변경 기사단 입단 시험 통과하기').length, 3);
  assert.deepEqual(goalPath(g, '근무 절차 확인하기'), []);
});

// Done beats come from the game's own lines in order; the rest keep where and what (the 2026-11-17 run: after the wolves the
// writer had no "go back to 북문 초소" and offered marking the site with bones).
// A job the writer gives (user 2026-12-01: the scene AI decides): a prepared job as worded, a story title at its first step,
// or the writer's own errand as written; a prepared step named out of turn is taken as named. Nothing it takes is dropped.
test('a job the writer gives is a prepared job or its own errand, never dropped', () => {
  const g = { ...games[0], wizardMain: '잿빛 문장의 기사' } as Game, q = '변경 기사단 입단 시험 통과하기', patrol = '견습 순찰로 진흙 골목의 장물 거래 단속하기';
  const s = { ...structuredClone(turns[0].session), quests: [], log: ['시스템: 목표 완료 — ' + q], relationships: [] };
  assert.ok(offerableJobs(g, s).some(j => j.q === patrol && j.giver === '에드리아 하르트'), 'the next main step is offered, with who hands it');
  assert.equal(preparedGoal(g, s, patrol), patrol);
  const exam = { ...s, quests: [q], log: [] };
  assert.equal(preparedGoal(g, exam, patrol), patrol, 'a later main step named out of turn is taken (the writer decided)');
  assert.equal(preparedGoal(g, exam, patrol, [q]), patrol, 'closed in the same talk: it comes');
  assert.equal(preparedGoal(g, s, '성채 지하 냉실'), '레지나를 도와 성채 살림 거들기', 'a named story starts at its first step');
  assert.equal(preparedGoal(g, s, '신전의 비밀 지키기'), '신전의 비밀 지키기', 'the writer\x27s own errand stays as written, not swapped for a story');
  assert.equal(preparedGoal(g, s, '북문 밖 늑대 무리 쫓아내기'), '북문 밖 굶주린 늑대 무리 쫓아내기', 'a prepared job in other words is that job, as before ab2bf8a (G52)');
});

test('goal path marks the beats the writer said happened, in order, and keeps place and action for the rest', () => {
  const g = { ...games[0], wizardMain: '잿빛 문장의 기사' } as Game, q = '변경 기사단 입단 시험 통과하기';
  const base = { ...structuredClone(turns[0].session), quests: [q], log: ['전투: 승리 — 굶주린 늑대 무리를 쓰러뜨렸다'] };
  const beats = goalPath(g, q).map(l => l.split(' → ')[1]);
  const path = (delivered: string[]) => goalPath(g, q, { ...base, delivered });
  assert.match(path([])[0], /^북문 초소에서 에드리아 하르트/);
  assert.equal(path([]).filter(x => x.startsWith('이미 일어남:')).length, 0, 'a fight in the log alone marks nothing: the writer says what happened');
  assert.deepEqual(path(beats.slice(0, 2)).map(x => x.startsWith('이미 일어남:')), [true, true, false]);
  assert.match(path(beats.slice(0, 2))[2], /^북문 초소에서 에드리아 하르트.* → 에드리아가 늑대를 쫓아낸/);
  // Each beat by itself: an unmarked first beat no longer hides a second one the writer marked (권민재, 2026-12-01).
  assert.deepEqual(path([beats[1]]).map(x => x.startsWith('이미 일어남:')), [false, true, false]);
  assert.ok(path(beats).every(x => x.startsWith('이미 일어남:')));
  // [단계 완료: 그 줄] names the beat; a bare one is the current goal's next.
  const s = { ...base, delivered: [] } as Session;
  assert.equal(beatNamed(g, s, '')?.then, beats[0], "a bare mark is the current goal's next line, as before ab2bf8a (G72)");
  assert.equal(beatNamed(g, s, goalPath(g, q)[1])?.then, beats[1]);
  assert.equal(beatNamed(g, s, '아무 상관 없는 일'), undefined);
});


// A far place is reached through the near ones, and every place on the map can be reached.
test('map routes go through near places', () => {
  const map = games.flatMap(g => g.maps || []).find(m => m.pins.some(p => p.name === '레븐홀트') && m.pins.some(p => p.name === '사레타'))!;
  const at = (n: string) => map.pins.find(p => p.name === n)!;
  const near = reachablePins(map, at('레븐홀트')).map(p => p.name);
  console.log('레븐홀트 near:', near.join(', '), '| to 사레타:', mapRoute(map, at('레븐홀트'), at('사레타').id).map(p => p.name).join(' → '));
  assert.ok(near.length >= 1 && near.length < map.pins.length - 1);
  assert.ok(near.includes('그림우드') && !near.includes('해신의 섬'));
  assert.ok(mapRoute(map, at('레븐홀트'), at('사레타').id).length > 1);
  for (const a of map.pins) for (const b of map.pins) if (a.id !== b.id && a.kind !== 'event' && b.kind !== 'event' && a.kind !== 'exit') assert.ok(mapRoute(map, a, b.id).length > 0, a.name + ' → ' + b.name);
});

// Small things early are easy and pay little; a goal pays by where it came from (a duty briefing paid like the entrance exam).
test('weights set DC and pay', () => {
  const g = { ...games[0], wizardMain: '잿빛 문장의 기사' } as Game;
  assert.equal(questWeight(g, finaleQuest(g)!), 'decisive');
  assert.equal(questWeight(g, '침몰한 금고선'), 'normal');
  assert.equal(questWeight(g, '북문 초소 근무와 보고 절차 확인하기'), 'small');
  assert.equal(checkDc('small', 1), 4);
  assert.ok(checkDc('decisive', 99) <= 20);
});

// A won roll pays nothing of its own (user 2026-11-26), whatever numbers the bookkeeper wrote for the scene.
// A roll's own cost (the hurt of a failure) is the game's; what else the outcome scene moved is the writer's tags (2026-11-27).
test('a roll pays only its own cost; the writer tags carry the rest', () => {
  const t = turns[0], g = gameOf(t.gameId);
  const dice = (success: boolean) => ({ ability: 'str', label: '표적 베기', dc: 14, weight: 'big' as const, die: success ? 18 : 2, modifier: 0, total: success ? 18 : 2, success, critical: '' });
  const run = (success: boolean, extra: Record<string, unknown>) => applyReply(g, structuredClone(t.session), { ...structuredClone(t.data), ...extra }, t.message, { diceResult: dice(success) }).session;
  const base = run(true, { goldDelta: 0, hpDelta: 0 });
  assert.equal((run(true, { goldDelta: 7, hpDelta: 0 }).characterGold || 0) - (base.characterGold || 0), 7, 'gold the outcome scene moved counts');
  assert.ok(run(false, { goldDelta: 0, hpDelta: 0 }).hp < base.hp, 'a failure hurts by the game');
});

// Gear that raises max HP keeps a full hero full, and never heals one who took it off and put it back on.
test('gear refits HP', () => {
  const t = turns[0], g = gameOf(t.gameId);
  const bare = { ...structuredClone(t.session), equipped: {}, itemInfo: { 시험부적: { grade: 3, kind: 'accessory' } } } as Session;
  const worn = { ...bare, equipped: { accessory: '시험부적' } } as Session;
  const full = { ...bare, hp: maxHpOf(g, bare) };
  assert.ok(maxHpOf(g, worn) > maxHpOf(g, bare));
  assert.equal(refitHp(g, full, worn), maxHpOf(g, worn));
  assert.equal(refitHp(g, { ...bare, hp: 10 }, worn), 10);
});


// No main story: no act's foes are set; the final boss stays off stage until the finale (user, 2026-11-16).
test('the final boss stays off stage until the finale', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'));
  assert.ok(t0, 'fixture missing');
  const g = gameOf(t0.gameId), early = structuredClone(t0.session);
  const { now, later } = storyFoes(g, early);
  assert.ok(!now.includes(finalBoss(g)!) && later.includes(finalBoss(g)!), `now: ${now} later: ${later}`);
  assert.ok(!writerFoes(g, early).some(f => f.name === finalBoss(g)), 'the writer was offered the final boss in act 1');
});
// session 0wxcoq1ef: Lv.5 at 17% of the story. A finished goal lifts the hero to the level the new progress calls for.
test('a finished goal brings the hero up to the story level', () => {
  assert.deepEqual([0, 0.17, 0.25, 0.5, 0.75, 0.9, 1].map(storyLevel), [1, 17, 25, 50, 75, 90, 100]);
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  // A side goal moves no bar (user 2026-11-26: a region step was +5 levels): it pays its own experience, under a level.
  const finish = (level: number, storyPoints = 4) => run({ ...t0, session: { ...structuredClone(t0.session), level, xp: 0, storyPoints, quests: ['떠돌이 상인 호위하기'] }, data: { ...t0.data, ambush: '', completedQuests: ['떠돌이 상인 호위하기'] } }).session;
  const low = finish(20);
  assert.equal(low.storyPoints, 4);
  assert.equal(low.level, 20, 'a side goal is no level jump');
  // A hero behind the story (points from the main line) is caught up when a goal finishes.
  const behind = finish(5, 9), p = storyProgress(g, behind)!;
  assert.equal(behind.level, storyLevel(p.done / p.total), 'caught up to the story');
  // The main line done, the same goal pays ×6 (user 2026-12-03): Lv.80 to the final boss in a handful of side goals.
  const line = mainChain(g)!.slice(0, -1).map(st => `시스템: 목표 완료 — ${st.q}`);
  const pay = (log: string[]) => { const r = run({ ...t0, session: { ...structuredClone(t0.session), level: 80, xp: 0, storyPoints: 28.8, log, quests: ['떠돌이 상인 호위하기'] }, data: { ...t0.data, ambush: '', completedQuests: ['떠돌이 상인 호위하기'] } }); return r.session.level || 1; };
  assert.equal(pay(line), 81, `after the main line this small goal (0.2 of a level) is 1.2 levels: ${pay(line)}`);
  assert.equal(pay([]), 80, 'before it, under a level');
});
// Any finished goal moves the bar; the boss's story line (the old main story) carries 80% of it and, once done, opens the way
// to the final boss at once, at whatever percent: the player goes now or grows first (user 2026-11-20).
const doneLines = (qs: string[]) => qs.map(q => `시스템: 목표 완료 — ${q}`);
// The 봉인 의식 lines done: the final boss comes out only after them (user 2026-12-04).
const sealsDone = (g: Game) => mainChain(g)!.flatMap(st => st.beats).flatMap(b => b.do === 'search' && b.seal ? [b.then] : []);
test('the boss story line opens the final boss; other goals fill the bar', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId), s = structuredClone(t0.session);
  const side = withStory(g, s, ['동네 꼬마의 잃어버린 고양이 찾기']);
  assert.equal(side.storyPoints || 0, s.storyPoints || 0, 'a side goal moves no bar (user 2026-11-26)');
  const line = mainChain(g)!.slice(0, -1), total = storyProgress(g, s)!.total;
  assert.equal(Math.round(storyPointsOf(g, line.map(st => st.q)) / total * 100), 80, 'the whole line is 80% of the bar');
  for (const main of ['잿빛 문장의 기사', '붉은 그릇', '바다 건너온 용병']) {
    const g2 = { ...g, wizardMain: main } as Game, l2 = mainChain(g2)!.slice(0, -1);
    assert.equal(Math.round(storyPointsOf(g2, l2.map(st => st.q)) / total * 100), 80, main);
  }
  const before = { ...s, log: [...s.log, ...doneLines(line.slice(0, -1).map(st => st.q))] };
  assert.ok(!bossOpen(g, before), 'the way opened before the line was done');
  const lastStep = line[line.length - 1].q;
  const late = withStory(g, { ...before, log: [...before.log, ...doneLines([lastStep])] }, [lastStep]);
  assert.ok(storyProgress(g, late)!.percent < 100, 'the line alone does not fill the bar');
  assert.notEqual(late.focus, finaleQuest(g), 'the game no longer sets the finale as the goal');
  assert.ok(offerableJobs(g, late).some(j => j.q === finaleQuest(g)), 'the finale is a job the writer may hand on');
  assert.ok(late.log.some(l => l.includes('최종 보스로 가는 길이 열렸습니다') && l.includes(bossPlace(g)!)), 'no word where the boss waits');
  assert.ok(!(late.quests || []).some(q => alikeQuest(q, mainChain(g)!.slice(-1)[0].q)), 'the boss step came as a second goal beside the finale');
  assert.ok(!storyFoes(g, late).now.includes(finalBoss(g)!), 'the final boss came to the player away from its place');
  const lair = (g.maps || []).flatMap(m => m.pins.map(p => ({ mapId: m.id, pinId: p.id, name: p.name }))).find(p => p.name === bossPlace(g))!;
  const there = { ...late, mapId: lair.mapId, pinId: lair.pinId, scenePlace: undefined, delivered: [...(late.delivered || []), ...sealsDone(g)] };
  assert.ok(!storyFoes(g, { ...there, delivered: late.delivered }).now.includes(finalBoss(g)!), 'the final boss came out before the ritual');
  assert.ok(storyFoes(g, there).now.includes(finalBoss(g)!), 'the finale goal fights the final boss');
  assert.ok(writerFoes(g, there).some(f => f.name === finalBoss(g)), 'the writer may bring the final boss at its place');
  assert.ok(!storyFoes(g, { ...there, storyPoints: total, log: s.log }).now.includes(finalBoss(g)!), '100% by side goals opened the boss');
  const r = run({ ...t0, session: { ...late, bossDown: true } });
  assert.equal(r.session.goalCompleted, true);
  assert.equal(storyProgress(g, r.session)!.percent, 100, 'the final boss down fills the bar');
  assert.equal(r.session.level, late.level, 'the ending keeps the level where the final boss found it');
  const boss = foesOf(defaultMapGenre(g)).find(x => x.name === finalBoss(g))!;
  assert.equal(foeLevel(g, late, boss), levelForTier(boss.power), "the final boss keeps its own level");
  const r2 = run({ ...t0, session: late, data: { ...t0.data, finalGoalCompleted: true } });
  assert.notEqual(r2.session.goalCompleted, true);
});
// Once the way is open the boss waits at its place and comes out when the player is there (user, 2026-11-16: "자연스럽게 최종 보스 위치로 가게").
test('the final boss waits at its place once its story line is done', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'));
  assert.ok(t0, 'fixture missing');
  const g = gameOf(t0.gameId), s0 = structuredClone(t0.session), place = bossPlace(g)!;
  // The map's own name for the story's place (마탑 본탑 → 마탑 본부; 가라앉은 등대 was 가라앉는 on older maps, renamed on load).
  assert.equal(place, '가라앉은 등대');
  assert.equal(bossPlace({ ...g, wizardMain: '붉은 그릇' } as Game), '마탑 본부');
  assert.equal(bossPlace({ ...g, wizardMain: '바다 건너온 용병' } as Game), '회색 탑 폐허');
  assert.ok(finaleQuest(g)!.startsWith(place) && goalPath(g, finaleQuest(g)!).some(l => l.startsWith(place)), 'the finale goal names the place');
  const line = mainChain(g)!.slice(0, -1);
  const turn = (sess: Session) => run({ ...t0, session: { ...sess, log: [...sess.log, ...doneLines(line.map(st => st.q))], quests: ['떠돌이 상인 호위하기'] }, data: { ...t0.data, ambush: '', completedQuests: ['떠돌이 상인 호위하기'] } });
  const away = turn(s0);
  assert.notEqual(away.session.threat?.npc, finalBoss(g), 'the boss came to the player away from its place');
  const pin = (g.maps || []).flatMap(m => m.pins.map(p => ({ mapId: m.id, pinId: p.id, name: p.name }))).find(p => p.name === place)!;
  const at = { ...s0, mapId: pin.mapId, pinId: pin.pinId, scenePlace: undefined };
  assert.equal(turn(at).session.threat?.npc, undefined, 'the game brought the boss out by itself on arrival');
  const done = { ...at, log: [...at.log, ...doneLines(line.map(st => st.q))], quests: [] as string[], delivered: [...(at.delivered || []), ...sealsDone(g)] };
  assert.equal(storyFights(g, done)[0]?.foe, finalBoss(g), 'the scene is told the boss waits here');
  const there = run({ ...t0, session: done, data: { ...t0.data, ambush: finalBoss(g)!, completedQuests: [] } });
  assert.equal(there.session.threat?.npc, finalBoss(g));
  assert.ok(there.session.log.some(l => l.startsWith('시스템: 최종 보스 ')));
});
// The GM is told the goal and its steps wherever the player is: blanked away from the goal's places, 회색 탑 had nothing to
// steer by for 13 turns in three runs. A talk's job rides along as other work, never as the current goal.
test('the GM always gets the current goal and its steps', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const pin = (n: string) => (g.maps || []).flatMap(m => m.pins.map(p => ({ mapId: m.id, pinId: p.id, name: p.name }))).find(p => p.name === n)!;
  const exam = '변경 기사단 입단 시험 통과하기';
  const away = { ...structuredClone(t0.session), mapId: pin('변경백가 영지').mapId, pinId: pin('변경백가 영지').pinId, scenePlace: undefined, quests: [exam], focus: exam, task: { text: '다른 짐승의 흔적 찾기', at: 0 } };
  const sent = gmGoal(g, away);
  assert.equal(sent.currentGoal, exam);
  assert.ok(sent.goalPath.length > 0 && sent.goalPath.some(x => x.includes('북문 초소')), 'steps name where to go');
  assert.deepEqual(sent.quests, [exam, '다른 짐승의 흔적 찾기'], "every goal can be closed by the writer's [끝남]");
});
test("the goal is never hidden, and what a talk partner knows of it is the writer's", () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId), exam = '변경 기사단 입단 시험 통과하기', job = '레지나를 도와 성채 살림 거들기';
  const s = { ...structuredClone(t0.session), mode: undefined, talkNpc: undefined, party: [], quests: [exam, job], focus: exam, log: [], delivered: [] };
  assert.equal(gmGoal(g, s).currentGoal, exam);
  const talk = gmGoal(g, { ...s, mode: 'talk', talkNpc: '레지나 발트' });
  assert.equal(talk.currentGoal, exam);
  assert.ok(!('goalKnown' in talk), 'the game no longer marks who knows the goal');
  assert.ok((talk.goalPaths?.[job] || []).length > 0, 'the other goals come with their prepared paths');
});
// n22qfysdm: a letter written at 회색 탑 counted as its 맹세문 search, the step closed with neither the 맹세문 nor 에드리아's order
// ever told, and 다이어울프 came as the goal for no reason in the story. The game now tells the writer the beat and counts it once told.
test('a beat the writer was not told does not count, and the director sees where the story stands', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const tower = '회색 탑 폐허를 차지한 해골 병사 소탕하기';
  const s0 = { ...structuredClone(t0.session), mode: undefined, talkNpc: undefined, scenePlace: '회색 탑 폐허', quests: [tower], focus: tower, task: undefined, delivered: [] as string[],
    log: ['시스템: 새 목표 — ' + tower, '전투: 승리 — 해골 병사를 쓰러뜨렸다', '플레이어: 편지를 보낸다', 'GM: 【회색 탑 폐허 · 낮】 순찰병에게 편지를 맡긴다.'] };
  const left = (s: Session) => goalPath(g, tower, s).filter(x => !x.startsWith('이미')).length;
  assert.equal(left(s0), 3, 'a fight and a scene there, untold, are nothing yet');
  const due = beatNamed(g, s0, nextLine(g, s0));
  assert.equal(due?.do, 'defeat', 'a fight in the log is not the beat: the writer says when it happened');
  const won = { ...s0, delivered: [due!.then] }, search = beatNamed(g, won, nextLine(g, won));
  assert.equal(search?.do, 'search');
  const res = applyReply(g, { ...won, log: [...won.log, '플레이어: 벽을 살핀다'] }, { text: '【회색 탑 폐허 · 낮】 벽에서 옛 맹세문이 드러난다.', choices: [], stepDone: [nextLine(g, won)] }, '벽을 살핀다').session;
  assert.deepEqual(res.delivered, [due!.then, search!.then], 'the writer said it: delivered');
  assert.deepEqual(applyReply(g, { ...won, log: [...won.log, '플레이어: 벽을 살핀다'] }, { text: '【회색 탑 폐허 · 낮】 벽을 살폈지만 아무것도 없다.', choices: [], stepDone: [] }, '벽을 살핀다').session.delivered, [due!.then], 'not said: not counted');
  assert.equal(left(res), 1);
  const status = storyStatus(g, s0);
  assert.ok(status.some(l => l.startsWith('지금: ' + tower) && l.includes('맹세문')), 'the director gets the current step and what is left');
  assert.ok(status.some(l => l.startsWith('앞으로: ')));
  // session 0wxcoq1ef: the 맹세문 came in the scene right after the fight, no player line before it; told, so it counts.
  const fight = { ...s0, log: ['시스템: 새 목표 — ' + tower, '전투: 승리 — 해골 병사를 쓰러뜨렸다', '시스템: 전투 종료 — 승리'] };
  const after = applyReply(g, fight, { text: '【회색 탑 폐허 · 낮】 돌가루 아래에서 옛 맹세문이 드러난다.', choices: [], stepDone: [goalPath(g, tower)[0], goalPath(g, tower)[1]] }, '전투 결과: 승리').session;
  assert.deepEqual(after.delivered, [due!.then, search!.then], 'the writer names both lines it wrote out');
  assert.equal(left(after), 1);
});
test('a search inside the city the hero stands in is due once they walk there, told and counted (파도의 성소 at 【사레타】)', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const goal = '파도의 성소와 마탑 항구 관측소에서 가문의 옛 기록 찾기';
  const map = (g.maps || []).find(m => m.pins.some(p => p.name === '사레타'))!, pin = map.pins.find(p => p.name === '사레타')!;
  const s0 = { ...structuredClone(t0.session), mode: undefined, talkNpc: undefined, mapId: map.id, pinId: pin.id, scenePlace: '사레타', quests: [goal], focus: goal, task: undefined, delivered: [] as string[],
    log: ['시스템: 새 목표 — ' + goal, '플레이어: 사제에게 문장이 지워진 까닭을 묻는다'] };
  // The player walks there (routeFor); nothing takes them there on its own (toBeatPlace pulled every action to it, removed 2026-11-23).
  const there = { ...s0, scenePlace: routeFor(g, s0, '파도의 성소로 가서 옛 기록을 찾는다.')!.place! };
  assert.equal(there.scenePlace, '파도의 성소');
  const due = beatNamed(g, there, nextLine(g, there));
  assert.equal(due?.do, 'search');
  const res = applyReply(g, there, { text: '【사레타 · 낮】 사제가 성소 안쪽의 옛 기록을 펼친다.', choices: [], stepDone: [nextLine(g, there)] }, '사제에게 문장이 지워진 까닭을 묻는다').session;
  assert.deepEqual(res.delivered, [due!.then], 'the writer heading it 【사레타】 does not undo what the game handed over');
  assert.equal(goalPath(g, goal, res).filter(x => !x.startsWith('이미')).length, 2, 'the 관측소 and 7번 부두 steps are left');
  assert.deepEqual(foundHere(g, there), [], 'nothing found here yet');
  assert.deepEqual(foundHere(g, res), [due!.then], 'once told, a look here again has nothing new');
});
test('a place in this city by one word of its name moves there; a word two places share does not (성소에 들러, 2026-11-26)', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const at = (city: string) => { const map = (g.maps || []).find(m => m.pins.some(p => p.name === city))!, pin = map.pins.find(p => p.name === city)!; return { ...structuredClone(t0.session), mode: undefined, talkNpc: undefined, mapId: map.id, pinId: pin.id, scenePlace: city }; };
  const saretta = at('사레타');
  assert.equal(routeFor(g, saretta, '성소에 들러 사제에게 옛 기록을 보여 달라고 청한다.')?.place, '파도의 성소');
  assert.equal(routeFor(g, saretta, '관측소로 가서 일지를 찾는다.')?.place, '마탑 항구 관측소');
  assert.equal(routeFor(g, saretta, '여관에 들러 쉰다.')?.place, '갈매기 둥지 여관');
  // A decision option is the game text the AI never reads for a place; the game reads it (5th test: picked three times, no move).
  assert.equal(routeFor(g, saretta, '산호 동굴 해안의 바닷길로 혼자 먼저 들어간다')?.pin?.name, '산호 동굴 해안');
  assert.equal(routeFor(g, saretta, '성소의 기록을 들고 간다.'), undefined, 'not headed there: no move');
  const raven = at('레븐홀트');
  assert.equal(routeFor(g, raven, '북문으로 이동한다.')?.place, '북문 초소');
  assert.equal(routeFor(g, raven, '장터로 돌아간다.')?.place, '성문 앞 장터');
  assert.equal(routeFor(g, raven, '성채로 간다.')?.place, undefined, '변경 수비 성채 and 레븐홀트 성채 share it');
});
test('a search at the place just reached: the bookkeeper reads whether the arrival scene did it (4th test, 파도의 성소 never found)', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const goal = '파도의 성소와 마탑 항구 관측소에서 가문의 옛 기록 찾기';
  const map = (g.maps || []).find(m => m.pins.some(p => p.name === '사레타'))!, pin = map.pins.find(p => p.name === '사레타')!;
  const there = { ...structuredClone(t0.session), mode: undefined, talkNpc: undefined, mapId: map.id, pinId: pin.id, scenePlace: '파도의 성소', quests: [goal], focus: goal, task: undefined, delivered: [] as string[],
    log: ['시스템: 새 목표 — ' + goal, '플레이어: 파도의 성소로 가서 지워진 문장의 내력을 묻는다'] };
  const move = '시스템이 이동을 확정했습니다. 플레이어가 파도의 성소에 도착했습니다.';
  const scene = { text: '【파도의 성소 · 낮】 사제에게 옛 기록을 청해 함께 서고를 뒤진다.', choices: [] };
  const no = applyReply(g, there, { ...scene, stepDone: [] }, move).session;
  assert.deepEqual(no.delivered, [], 'arrived only: not found');
  const yes = applyReply(g, there, { ...scene, stepDone: [nextLine(g, there)] }, move).session, then = beatNamed(g, there, nextLine(g, there))!.then;
  assert.deepEqual(yes.delivered, [then]);
  assert.ok(!yes.log.some(l => l.startsWith('시스템: 찾아낸 것')), 'told once, by the writer: no line of its own');
  assert.deepEqual([yes.savePoint, no.savePoint], [true, undefined], 'a step done is the next save point');
  assert.equal(goalPath(g, goal, yes).filter(x => !x.startsWith('이미')).length, 2, 'the 관측소 and 7번 부두 steps are next');
});
// Being at 사레타 is the game's fact, the cart handed to 오틸리에 is the bookkeeper's reading (4th test 2026-11-27: the gate
// scene had no one there, the goal closed anyway and her line about the crest was never said).
test('an arrival step counts only when the bookkeeper reads it happened', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const goal = '기사단의 세금 마차를 사레타까지 호송하기';
  const map = (g.maps || []).find(m => m.pins.some(p => p.name === '사레타'))!, pin = map.pins.find(p => p.name === '사레타')!;
  const there = { ...structuredClone(t0.session), mode: undefined, talkNpc: undefined, mapId: map.id, pinId: pin.id, scenePlace: undefined, quests: [goal], focus: goal, task: undefined, delivered: [] as string[],
    log: ['시스템: 새 목표 — ' + goal, '전투: 승리 — 고블린 약탈대를 쓰러뜨렸다', '플레이어: 마차를 끌고 사레타로 들어간다'] };
  there.delivered = [beatNamed(g, there, nextLine(g, there))!.then];
  const beat = beatNamed(g, there, nextLine(g, there))!;
  assert.equal(beat.do, 'reach', 'the fight told, the arrival is next');
  const scene = { text: '【사레타 · 아침】 마차를 넘겨받을 사람은 보이지 않습니다.', choices: [] };
  assert.deepEqual(applyReply(g, there, { ...scene, stepDone: [] }, '마차를 끌고 사레타로 들어간다').session.delivered, there.delivered, 'arrived, nothing said: not counted');
  assert.deepEqual(applyReply(g, there, { ...scene, stepDone: [nextLine(g, there)] }, '마차를 끌고 사레타로 들어간다').session.delivered, [...there.delivered, beat.then]);
});
test('one place decides a move: walks in town, pins with the spot, refusals, and the heading follows (진흙 골목 stall, 2026-11-20)', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const map = (g.maps || []).find(m => m.pins.some(p => p.name === '레븐홀트'))!, city = map.pins.find(p => p.name === '레븐홀트')!;
  const s0 = { ...structuredClone(t0.session), mode: undefined, talkNpc: undefined, mapId: map.id, pinId: city.id, scenePlace: '북문 초소', log: [] as string[] };
  assert.deepEqual(routeFor(g, s0, '장물 거래와 무기의 출처를 조사하러 진흙 골목으로 간다'), { place: '진흙 골목' }, 'a place in this city is a walk');
  assert.equal(routeFor(g, { ...s0, scenePlace: '진흙 골목' }, '진흙 골목으로 간다'), undefined, 'already there: no move, the action is played here');
  assert.equal(routeFor(g, s0, '장물아비를 다그친다'), undefined, 'no travel word, no move');
  const tower = routeFor(g, s0, '회색 탑 폐허로 간다');
  assert.equal(tower?.pin?.name ?? tower?.why?.slice(0, 6), tower?.pin ? '회색 탑 폐허' : '회색 탑 폐허', 'a world pin is a map move or a reason why not');
  const away = map.pins.find(p => p.name === '그림우드')!;
  const back = routeFor(g, { ...s0, pinId: away.id, scenePlace: undefined }, '북문 초소로 돌아가 보고한다');
  assert.equal(back?.pin?.name, '레븐홀트'); assert.equal(back?.place, '북문 초소', 'the city pin carries the spot the scene opens at');
  const wolves = routeFor(g, s0, '늑대 무리를 처리하러 그림우드 숲 가장자리로 간다');
  assert.equal(wolves?.pin?.name, '그림우드'); assert.equal(wolves?.place, '그림우드 숲 가장자리', 'a spot named after another pin is in that pin, not this city (stayed at 레븐홀트, 2026-11-20)');
  assert.deepEqual(routeFor(g, { ...s0, pinId: away.id, scenePlace: undefined }, '그림우드 숲 가장자리로 간다'), { place: '그림우드 숲 가장자리' }, 'at 그림우드 it is a walk');
  const res = applyReply(g, { ...s0, scenePlace: '진흙 골목' }, { text: '【북문 초소 · 낮】\n\n당신은 초소를 나섭니다.', choices: ['장물아비를 찾는다'] }, '조사한다').session;
  assert.equal(res.scenePlace, '진흙 골목', 'the writer\'s heading never moves the player');
});
test('a level-up never lowers 전투력 (Howard Lee 2026-12-05: Lv.81→82, 18.1k→16.7k)', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId), s = structuredClone(t0.session);
  const powers = [70, 75, 80, 81, 82, 83, 84, 88].map(level => playerPower(g, { ...s, level }));
  powers.slice(1).forEach((p, i) => assert.ok(p >= powers[i], `Lv step ${i}: ${powers[i]} → ${p}`));
});
test('auto-play puts on carried gear only when it raises 전투력', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const s0 = { ...structuredClone(t0.session), equipped: { weapon: '낡은 롱소드' }, inventory: ['낡은 롱소드', '좋은 검', '나쁜 검', '가죽 갑옷'],
    itemInfo: { '낡은 롱소드': { grade: 1, kind: 'weapon' }, '좋은 검': { grade: 3, kind: 'weapon' }, '나쁜 검': { grade: 0, kind: 'weapon' }, '가죽 갑옷': { grade: 1, kind: 'armor' } } } as Session;
  const s1 = bestGear(g, s0);
  assert.deepEqual(s1.equipped, { weapon: '좋은 검', armor: '가죽 갑옷' });
  assert.ok(playerPower(g, s1) > playerPower(g, s0));
  assert.equal(bestGear(g, s1), s1, 'nothing better left: unchanged');
});
// The hero is 당신 on screen even when a reply copies the inputs' word 주인공 (T62: "주인공의 돌진을 정면으로 맞이한다").
test('a reply that says 주인공 reads 당신', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const r = applyReply(g, structuredClone(t0.session), { text: '바레나가 주인공의 돌진을 맞이한다.', choices: ['주인공은 물러선다.'] }, '돌진한다');
  assert.ok(r.session.log.some(l => l.includes('당신의 돌진')) && !r.session.log.some(l => l.includes('주인공')));
  assert.deepEqual(r.session.suggestedActions, ['당신은 물러선다.']);
});
// A quote the writer left empty is caught so the scene is written again (6th test T25, T26, T123).
test('a scene with an emptied quote is caught, a whole one is not', () => {
  for (const t of ['카시아가 떨어뜨린 쪽지에는 이라고 적혀 있었습니다.', '뒷면의 밀랍 봉인에는 라는 이름이 찍혀 있습니다.', '품에는 그녀의 이름과 이라는 말이 적힌 메모가 있습니다.']) assert.ok(blankQuote(t), t);
  for (const t of ['쪽지에는 “그믐밤, 북문 밖 수레 둘”이라고 적혀 있습니다.', '봉투에는 “테오도라 전하께” 라고 적혀 있습니다.', '쪽지에는 그믐밤 북문 밖의 수레 둘이 적혀 있었습니다.', '그는 사레타라고 불리는 항구로 갑니다.']) assert.ok(!blankQuote(t), t);
});
// Abilities count in 전투력 and scale with the fight (user 2026-12-01); a foe's 전투력 doesn't move with the hero's health.
test('abilities count in 전투력, foes differ by build, the card ignores current health', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const s0 = { ...structuredClone(t0.session), level: 40, hp: 500, equipped: { armor: '가죽 갑옷' }, inventory: ['가죽 갑옷'], itemInfo: { '가죽 갑옷': { grade: 4, kind: 'armor' } } } as Session;
  const thorny = { ...s0, itemInfo: { '가죽 갑옷': { grade: 4, kind: 'armor', skill: { id: 'thorns', name: '가시' } } } } as Session;
  assert.ok(playerPower(g, thorny) > playerPower(g, s0), '가시 raises 전투력');
  const troll = foeCombat({ npc: '숲 트롤', monster: true }, 5, 40), wyvern = foeCombat({ npc: '와이번', monster: true }, 5, 40);
  assert.ok(troll.enemyMaxHp > wyvern.enemyMaxHp && troll.enemyDamage < wyvern.enemyDamage, 'a troll is tough, a wyvern fierce');
  assert.equal(fightOdds(g, s0, troll).power, fightOdds(g, { ...s0, hp: 100 }, troll).power);
});
test('the story may run ahead of its order: the next step\'s foe is fought at the player\'s level and passes the step before (넬\'s wyvern)', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const truth = '넬의 옛 파티가 몰살당한 날의 진실 듣기', wyvern = findFoe('fantasy', '와이번')!;
  const s0 = { ...structuredClone(t0.session), mode: undefined, level: 2, quests: [truth], focus: truth, delivered: [] as string[], log: ['시스템: 새 목표 — ' + truth] } as Session;
  assert.ok(storyFoes(g, s0).now.includes('와이번'), 'the next step\'s foe can be fought now');
  assert.equal(foeLevel(g, s0, wyvern, () => 0), 3, 'the story\'s foe: one or two over the player, not Lv.48');
  assert.equal(foeLevel(g, s0, wyvern, () => 0.99), 4);
  assert.equal(foeLevel(g, s0, wyvern), foeLevel(g, s0, wyvern), 'met again at the same level: the same level');
  const wolves = findFoe('fantasy', '굶주린 늑대 무리')!, at10 = { ...s0, level: 10 };
  assert.deepEqual([foeLevel(g, at10, wolves, () => 0), foeLevel(g, at10, wolves, () => 0.99)], [10, 13], 'an ordinary monster: the player\'s level to 3 over');
  // No death (user 2026-11-23): a lost fight goes back to the last save point, or wakes at HP 1 before the first (2026-11-27).
  const poor = { ...s0, characterGold: 0, inventory: ['낡은 롱소드'], equipped: { weapon: '낡은 롱소드' }, rewind: undefined };
  assert.equal(defeatCost(g, poor).lost, '', 'nothing to pay: just wakes up');
  assert.equal(defeatCost(g, poor).session.hp, 1);
  assert.equal(defeatCost(g, { ...poor, characterGold: 9 }).session.characterGold, 9, 'no toll of gold');
  const back = defeatCost(g, { ...poor, log: [...poor.log, '플레이어: 간다', '플레이어: 싸운다'], rewind: poor });
  assert.ok(back.back && back.session.log.length === poor.log.length + 1 && back.session.rewind === poor, 'turned back to the saved moment, which stays');
  const lostBack = defeatCost(g, { ...poor, log: [...poor.log, '플레이어: 싸운다', '전투: 패배 — 구울에게 쓰러졌다', '시스템: 전투 종료 — 패배'], rewind: poor, turns: 9 });
  assert.equal(lostBack.session.turns, 9, 'turns played are not rewound');
  assert.deepEqual(lostBack.session.log.slice(poor.log.length, -1), ['전투: 패배 — 구울에게 쓰러졌다', '시스템: 전투 종료 — 패배'], 'the defeat stays in the record (Howard Lee 2026-12-05)');
  // Someone walked past stays passed by here until the hero speaks to them again (실바엘 blocked the way three times, 2026-11-23).
  const ignored = { ...s0, handledNpcs: ['실바엘'], log: [...s0.log, '시스템: 실바엘을 무시하고 지나쳤습니다.'] };
  assert.deepEqual(passedBy(ignored), ['실바엘']);
  // Each person has their own bar for joining, the same every time (user 2026-12-01).
  const bars = ['넬', '바레나', '에드리아 하르트', '오틸리에 마른'].map(n => joinNeed(g, n));
  assert.deepEqual(joinNeed(g, '넬'), bars[0]);
  assert.ok(new Set(bars.map(x => `${x.affection}/${x.reputation}`)).size > 1 && bars.every(x => x.affection >= 5 && x.affection <= 75 && x.reputation >= 100));
  assert.deepEqual(passedBy({ ...ignored, log: [...ignored.log, '시스템: 실바엘과 대화를 시작했습니다.'] }), [], 'spoken to again: no longer passed by');
});
// Who is on stage is the bookkeeper's reading (user 2026-11-26), not whether the name is spelled in the text; only people the game knows.
test('the bookkeeper says who is on stage', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const s0 = { ...structuredClone(t0.session), mode: undefined, talkNpc: undefined, combat: null, sceneNpcs: [] as string[], handledNpcs: [] as string[], log: ['플레이어: 진흙 골목으로 간다'] };
  const stage = (present: string[]) => applyReply(g, s0, { text: '【진흙 골목 · 낮】 키 작은 소년이 천막 아래에서 손을 흔듭니다.', choices: ['천막을 살핀다'], presentNpcs: present }, '진흙 골목으로 간다').session.sceneNpcs;
  assert.deepEqual(stage(['핍']), ['핍'], 'written by look, still on stage');
  assert.deepEqual(stage(['처음 듣는 사람']), [], 'someone the game does not know stays off');
});
test('a scene that stops at an unmet person opens the talk with them, by name or by look', () => {
  const talkTo = (tag: string) => {
    const data: Record<string, unknown> = {};
    readWritten({ body: {} as never, state: { npcProfiles: [{ name: '핍', heroCalls: '골목의 정보통' }] } as never, data, prewritten: `【진흙 골목 · 낮】 골목의 정보통이 당신을 마주 봅니다.\n---\n${tag}`, mode: '', partner: '' });
    return data.talkTo;
  };
  assert.equal(talkTo('[대화: 핍]'), '핍');
  assert.equal(talkTo('[대화: 골목의 정보통]'), '핍');
});
// The writer says the step happened ([단계 완료]); the bookkeeper no longer judges it (user 2026-11-27: it said done for a scene
// that stopped before 오틸리에 spoke the step's line).
test("the step is done when the writer says so, in a scene or a talk", () => {
  const done = (prewritten: string, mode: string) => { const data: Record<string, unknown> = { stepDone: true }; readWritten({ body: {} as never, state: {} as never, data, prewritten, mode, partner: '오틸리에 마른' }); return data.stepDone; };
  assert.deepEqual(done('【사레타 · 아침】 오틸리에가 고삐를 받습니다.\n---\n[대화: 오틸리에 마른]', ''), [], 'stopped before she spoke');
  assert.deepEqual(done('【사레타 · 아침】 오틸리에가 고삐를 받고 웃습니다.\n---\n1. 성소로 간다\n[단계 완료]', ''), ['']);
  assert.deepEqual(done('그 문장은 여기서 오래전에 지워졌답니다.\n---\n1. 왜죠?\n[단계 완료: 사제에게 듣기 → 문장이 지워졌다]', 'talk'), ['사제에게 듣기 → 문장이 지워졌다'], 'the writer names the line');
  assert.deepEqual(done('마차는 제가 받을게요.\n---\n1. 네', 'talk'), []);
});
// The record only records (user 2026-11-27): what happened comes from the writer's tags; the bookkeeper's own judgment is dropped.
test("what a scene or talk did is the writer's tags, not the bookkeeper's reading", () => {
  const read = (prewritten: string, mode: string, fill: Record<string, unknown> = {}) => { const data: Record<string, unknown> = { reputationDelta: 80, xpGain: 'deed', hpDelta: -9, completedQuests: ['딴 일'], addQuests: [{ text: '지어낸 일' }], ...fill }; readWritten({ body: {} as never, state: {} as never, data, prewritten, mode, partner: '핍' }); return data; };
  const scene = read('【진흙 골목 · 밤】 카시아 곁에서 핍이 쪽지를 건넵니다.\n---\n[등장: 카시아]\n1.진흙 골목으로 가서 핍을 찾는다 [이동: 진흙 골목] [상대: 핍]\n2. 늑대에게 덤빈다 [전투: 늑대]\n3. 쪽지를 읽는다\n[맡음: 쪽지 주인 찾기 | 핍]\n[끝남: 창고 지키기]\n[호감: 핍 | +5 | 약속을 지키는 사람]\n[명성: +30]\n[성장: 큰 성취]\n[단련: agility(민첩)]\n[HP: -4]',
    '', { relationshipUpdates: [{ name: '카시아', met: true, relation: '장물아비', affection: 15 }, { name: '핍', met: false, affectionChange: 9 }] });
  assert.deepEqual(scene.choices, ['진흙 골목으로 가서 핍을 찾는다', '늑대에게 덤빈다', '쪽지를 읽는다']);
  assert.deepEqual(scene.goes, [{ do: '진흙 골목으로 가서 핍을 찾는다', to: '진흙 골목', talk: '핍', fight: '' }, { do: '늑대에게 덤빈다', to: '', talk: '', fight: '늑대' }, { do: '쪽지를 읽는다', to: '', talk: '', fight: '' }]);
  assert.deepEqual(scene.addQuests, [{ text: '쪽지 주인 찾기', giver: '핍' }]);
  assert.deepEqual([scene.completedQuests, scene.reputationDelta, scene.xpGain, scene.trained, scene.hpDelta], [['창고 지키기'], 30, 'deed', ['agility'], -4]);
  assert.deepEqual(scene.relationshipUpdates, [{ name: '카시아', met: true, relation: '', affectionChange: 0, because: '' }, { name: '핍', met: false, affectionChange: 5, because: '약속을 지키는 사람' }], 'who was met is kept; goodwill is the tag');
  assert.deepEqual(read('【진흙 골목 · 밤】 카시아가 웃습니다.\n---\n[등장: 카시아]\n1. 떠난다\n[호감: 카시아 | +5 | 약속을 지킴]', '').relationshipUpdates, [{ name: '카시아', met: true, relation: '', affectionChange: 5, because: '약속을 지킴' }], 'the person in front is moved as a change, which the game adds (에드리아 stayed 0, 5th test)');
  const quiet = read('【진흙 골목 · 밤】 비가 옵니다.\n---\n1. 기다린다', '');
  // The relation word is the writer's [관계] (G22): the bookkeeper's 장물아비 above is not taken.
  assert.equal((read('【진흙 골목 · 밤】 카시아가 웃습니다.\n---\n[등장: 카시아]\n[관계: 카시아 | 장물아비]', '').relationshipUpdates as { relation: string }[])[0].relation, '장물아비');
  assert.deepEqual([quiet.completedQuests, quiet.addQuests, quiet.reputationDelta, quiet.xpGain, quiet.hpDelta, quiet.relationshipUpdates], [[], [], 0, '', 0, []], 'no tag, nothing happened');
  const hit = read('【숲 · 밤】 늑대가 덤벼듭니다.\n---\n[전투: 늑대]', '', { ambush: '곰', presentNpcs: ['핍'] });
  assert.deepEqual([hit.ambush, hit.presentNpcs, quiet.presentNpcs], ['늑대', [], []], 'what attacks and who is here are the writer tags');
  const talk = read('그럼 가 봐.\n---\n[대화 끝: 북문으로 나간다 | 늑대 잡기]\n1. 북문으로 나간다 [이동: 북문 초소]\n2. 핍에게 더 묻는다 [상대: 핍]\n[명성: -10]', 'talk');
  assert.deepEqual(talk.afterChoices, ['북문으로 나간다', '핍에게 더 묻는다']);
  assert.ok((talk.goes as { do: string; to: string }[]).some(g => g.do === '북문으로 나간다' && g.to === '북문 초소'));
  assert.deepEqual([talk.reputationDelta, talk.completedQuests], [-10, []]);
  // A settled action with no job (a trade done, a promise kept) opens no goal (Howard Lee 2026-12-05: 상처풀 교환, 조용히 지내기).
  const traded = read('여기 상처풀이에요.\n---\n[대화 끝: 롱소드를 건네고 상처풀을 받는다]\n1. 롱소드를 건네고 상처풀을 받는다', 'talk');
  assert.deepEqual([traded.endTalk, traded.nextAction, traded.task], [true, '롱소드를 건네고 상처풀을 받는다', '']);
  const along = read('같이 가자.\n---\n[대화 끝: 북문으로 나간다 | 함께]\n1. 북문으로 나간다', 'talk');
  assert.deepEqual([along.task, along.joins], ['', true]);
  const roll: Record<string, unknown> = {};
  readWritten({ body: {} as never, state: { characterValues: { str: 10 } } as never, data: roll, prewritten: '---\n[판정: str | 보통 | 이후 | 문을 연다 | 성공하면 열린다 | 실패하면 들킨다 | 믿음: 핍]', mode: '', partner: '' });
  assert.equal(roll.checkPerson, '핍');
  // Money and things are the writer's tags; the bookkeeper's reading of them is dropped.
  const paid = read('【시장 · 낮】 핍에게 값을 치르고 단검을 받습니다.\n---\n1. 떠난다\n[골드: -10 | 단검 값]\n[얻음: 핍의 단검 | 무기 | 날이 짧은 단검]\n[잃음: 낡은 밧줄]', '', { goldMoves: [{ from: '주인공', to: '핍', amount: 99, words: '값' }], addItems: ['지어낸 물건'] });
  assert.deepEqual([paid.goldMoves, paid.goldDelta, paid.addItems, paid.removeItems], [null, -10, [{ name: '핍의 단검', kind: 'weapon', desc: '날이 짧은 단검' }], ['낡은 밧줄']]);
  assert.equal(goldOf(paid, ''), -10);
  // A typed action answered by a tag alone: turned down, sent somewhere, or a fight; a tag on a numbered choice is not one.
  assert.equal(read('---\n[안 됨: 그 검은 아직 당신 손에 없습니다. 궤짝을 열어 보시겠습니까?]', '').refused, '그 검은 아직 당신 손에 없습니다. 궤짝을 열어 보시겠습니까?');
  assert.deepEqual([read('---\n[이동: 항구 선창 | 상대: 바레나]', '').moveTo, read('---\n[이동: 항구 선창 | 상대: 바레나]', '').meet], ['항구 선창', '바레나']);
  assert.equal(read('---\n[전투: 바레나]', 'talk').fightNow, '바레나');
  assert.equal(scene.moveTo, undefined, "a scene's choice tags are not a move");
  assert.equal(read('그럼 덤벼 봐.\n---\n[전투: 바레나]', 'talk').fightNow, undefined, 'a reply that was spoken is not a tag-only answer');
});
test('a name slipped into another script is the known name its Korean words point to', () => {
  const cast = ['레지나 발트', '에드리아 하르트', '핍'];
  assert.equal(knownName(cast, 'レジナ 발트'), '레지나 발트');
  assert.equal(knownName(cast, 'レ지나 발트'), '레지나 발트');
  assert.equal(knownName(cast, '레지나 발트'), '레지나 발트');
  assert.equal(knownName(cast, 'ピップ'), '', 'nothing Korean left to go by: dropped');
});
test('a mid-reply gesture at a carried item reads as the item clue', () => {
  const inv = ['낡은 롱소드', '잿빛 갈매기 인장 반지'];
  assert.deepEqual(asideClue('에드리아 하르트', ['인장 반지를 잠시 바라보다'], inv), { item: '잿빛 갈매기 인장 반지', text: '에드리아 하르트가 인장 반지를 잠시 바라본다.' });
  assert.equal(asideClue('넬', ['반지를 들다'], ['은 반지'])?.text, '넬이 반지를 든다.');
  assert.equal(asideClue('넬', ['고개를 끄덕이다'], inv), null);
});

test('a roll counts only for what it changes later, and boss rolls wear the final boss down', () => {
  assert.equal(impactOf('전투'), 'combat');
  assert.equal(impactOf('이후'), 'later');
  assert.equal(impactOf('최종보스'), 'boss');
  assert.equal(impactOf('작음'), undefined);
  const t0 = turns.find(x => x.name.includes('다이어울프'));
  assert.ok(t0, 'fixture missing');
  const g = gameOf(t0.gameId), boss = finalBoss(g)!, s = { ...structuredClone(t0.session), lastCheck: null };
  assert.equal(fightEdge(g, { ...s, bossEdge: 2 }, boss).openCut, 0.2);
  assert.equal(fightEdge(g, { ...s, bossEdge: 9 }, boss).openCut, 0.3, 'capped at 30%');
  assert.equal(fightEdge(g, { ...s, bossEdge: 2 }, '회색 늑대').openCut, 0, 'only the final boss');
});

// A companion who came for one job goes home TEMP_MIN_ACTS actions after it closes (G53, user 2026-11-27); the writer's [떠남] any time.
test('a companion leaves only when the writer says so', () => {
  const t0 = turns[0], g = gameOf(t0.gameId);
  const s = { ...structuredClone(t0.session), mode: undefined, quests: [], party: ['에드리아 하르트', '넬'], tempParty: { '에드리아 하르트': '늑대 처리하기' }, tempSince: { '에드리아 하르트': -99 } };
  assert.deepEqual(dismissTemps(s).party, ['넬'], 'her job closed some actions ago: she goes home (G53, user 2026-11-27 "leaves when it is done")');
  const left = applyReply(g, s, { ...structuredClone(t0.data), leaves: ['에드리아 하르트'] }, t0.message, t0.ctx || {}).session;
  assert.deepEqual(left.party, ['넬']);
  assert.deepEqual(left.tempParty, {});
  assert.ok(left.log.some(l => /에드리아 하르트.*일행을 떠납니다/.test(l)));
});

test('someone who agreed to come along joins at once for any job', () => {
  const base = { ...structuredClone(turns[0].session), quests: [], party: [], tempParty: {} };
  const along = joinTemp(base, '브리아', '들것 옮기기');
  assert.deepEqual(along.party, ['브리아'], 'no foe needed');
  assert.equal(along.tempParty?.['브리아'], '들것 옮기기');
  assert.deepEqual(dismissTemps({ ...along, tempSince: { '브리아': playerActs(base) - 3 } }).party, [], 'the job (no open goal) done 3 actions ago: she goes home (G53)');
  assert.deepEqual(dismissTemps({ ...along, quests: ['들것 옮기기'], tempSince: { '브리아': playerActs(base) - 3 } }).party, ['브리아'], 'her job still open: she stays');
  assert.deepEqual(dismissTemps({ ...base, tempPending: { npc: '넬', goal: '발자국 추적하기' } }).party, ['넬'], 'an old save joins too');
  // Howard Lee 2026-12-05: 에드리아 left before the boss; her job counts as open while a goal worded like it is on the list.
  const boss = joinTemp(base, '에드리아 하르트', '가라앉은 등대에서 고룡 쓰러뜨리기');
  assert.deepEqual(dismissTemps({ ...boss, quests: ['가라앉은 등대에서 고룡을 쓰러뜨리기'], tempSince: { '에드리아 하르트': -99 } }).party, ['에드리아 하르트'], 'the boss goal still open: she stays');
});
test('the final boss is shut by 전투력 alone, the number the window shows', () => {
  const g = gameOf(turns[0].gameId), s = { ...structuredClone(turns[0].session), party: [] };
  assert.equal(bossShort(g, s), playerPower(g, s) < bossReady(g));
});

test('넬 is always in 그림우드 sketch; once she agrees in a talk she comes along for that job like anyone else', () => {
  const g = gameOf(turns[0].gameId), base = { ...structuredClone(turns[0].session), quests: [], party: [], tempParty: {}, sceneNpcs: [], task: undefined };
  assert.equal(guideOf(g, base, '그림우드'), '넬', 'the director must put her in the sketch');
  // 4차 T10·T17: she agreed to walk to the inn and left on the way; the job she took keeps her, wherever it leads.
  const job = '넬과 함께 부러진 방패 여관으로 가기';
  const along = joinTemp({ ...base, task: { text: job, at: 0 } }, '넬', job);
  assert.equal(guideOf(g, along, '그림우드'), '', 'already along: no new request');
  assert.deepEqual(dismissTemps({ ...along, tempSince: { '넬': -99 } }).party, ['넬'], 'stays while her job is open');
  assert.deepEqual(dismissTemps({ ...along, task: undefined, tempSince: { '넬': -99 } }).party, [], 'her job done and some actions on, she goes home (G53, user 2026-11-27 "leaves when it is done")');
});

test('the hidden task runs behind, a met person brings their own story, and a later step is taken as the writer names it', () => {
  const g = gameOf(turns[0].gameId), base = { ...structuredClone(turns[0].session), quests: ['변경 기사단 입단 시험 통과하기', '천 조각 쪽을 살핀다'], focus: '천 조각 쪽을 살핀다', focusAt: 0 };
  const took = { ...base, task: { text: '늑대 무리 처리하기', at: base.log.length } };
  const along = { ...took, party: ['브리아'], tempParty: { '브리아': '늑대 무리 처리하기' }, tempSince: { '브리아': -99 } };
  assert.deepEqual(dismissTemps({ ...along, task: undefined }).party, [], 'the task done some actions ago: she goes home (G53)');
  const met = { ...base, relationships: [{ id: 'x', name: '넬', relation: '', affection: 0 }] };
  assert.ok(personalStories(g, met).some(l => l.startsWith('넬 — 넬의 마지막 사냥')));
  assert.ok(!personalStories(g, { ...met, relationships: [] }).some(l => l.includes('넬의 마지막 사냥')), 'not before meeting');
  // The writer hands out a later main step while one is open: taken as named (user 2026-12-01: its call).
  const knight = { ...g, wizardMain: '잿빛 문장의 기사' } as Game, first = '변경 기사단 입단 시험 통과하기', second = '견습 순찰로 진흙 골목의 장물 거래 단속하기';
  const chasing = { ...base, quests: ['카시아가 빼돌린 물건의 행방 쫓기'], log: [...base.log, '시스템: 목표 완료 — ' + first, '시스템: 목표 완료 — ' + second] };
  assert.equal(preparedGoal(knight, chasing, '회색 탑 폐허를 차지한 해골 병사 소탕하기'), '회색 탑 폐허를 차지한 해골 병사 소탕하기');
  assert.equal(preparedGoal(knight, chasing, '회색 탑 폐허의 해골 병사들을 처치한다'), '회색 탑 폐허의 해골 병사들을 처치한다', 'other words are the writer\x27s own errand (2026-12-01)');
});

test('goodwill rises once per liked deed in five actions, and a first impression starts low', () => {
  const t = turns[0], g = gameOf(t.gameId), s = structuredClone(t.session);
  const who = (s.relationships || [])[0]?.name;
  if (who) {
    const up = { relationshipUpdates: [{ name: who, met: false, relation: '', affectionChange: 5, because: '좋아하는 일' }] };
    const one = applyReply(g, s, { ...structuredClone(t.data), ...up }, t.message, t.ctx || {}).session;
    const two = applyReply(g, one, { ...structuredClone(t.data), ...up }, t.message, t.ctx || {}).session;
    const a = (x: typeof s) => x.relationships!.find(r => r.name === who)!.affection;
    assert.equal(a(two), a(one), 'the same like again right away adds nothing');
    const met = applyReply(g, s, { ...structuredClone(t.data), relationshipUpdates: [{ name: who, met: true, relation: '', affectionChange: 5, because: '좋아하는 일' }] }, t.message, t.ctx || {}).session;
    assert.equal(a(met), Math.min(100, a(s) + 5), 'a change for someone met (in front) is added too');
  }
  const fresh = applyReply(g, { ...s, relationships: [] }, { ...structuredClone(t.data), text: '새로운 넬이 있다', relationshipUpdates: [{ name: '넬', met: true, relation: '초면', affection: 40 }] }, t.message, t.ctx || {}).session;
  const nel = fresh.relationships!.find(r => r.name === '넬');
  if (nel) assert.ok(nel.affection <= 10, 'first impression capped');
});

// Which goal leads is the writer's [목표:] (user 2026-12-01): an offer joins the list; the tag moves the focus.
test('the goal that leads is the one the writer names', () => {
  const t = turns[0], g = gameOf(t.gameId), exam = '변경 기사단 입단 시험 통과하기', offer = '이끼골에서 사라진 주민을 찾기';
  const s = { ...structuredClone(t.session), quests: [exam, offer], focus: exam, focusAt: 0 };
  assert.equal(currentGoalOf(applyReply(g, s, { ...structuredClone(t.data), addQuests: [], completedQuests: [] }, t.message, t.ctx || {}).session), exam, 'no tag: the goal stays');
  assert.equal(currentGoalOf(applyReply(g, s, { ...structuredClone(t.data), addQuests: [], completedQuests: [], focusGoal: offer }, t.message, t.ctx || {}).session), offer);
});
// Level-ups hand out stat points the player places; 전투력 and the odds read the same numbers the fight uses.
test('level-ups place their points by who the hero started as, and a stronger foe reads as riskier', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId), s0 = { ...structuredClone(t0.session), statPoints: 0, level: 3 };
  const val = (x: Session, k: string) => Number(x.characterValues?.[k] ?? growthFields(g).find(f => f.id === k)?.initial);
  const knight = growStats({ ...g, wizardStart: '몰락 기사 가문의 후계자' }, s0, 2).session;
  assert.equal(knight.statPoints, undefined, 'nothing left to place by hand');
  assert.equal(val(knight, 'strength') - val(s0, 'strength'), 5, 'a knight grows 근력 2.5 a level');
  assert.equal(val(knight, 'agility') - val(s0, 'agility'), 1);
  assert.equal(val(knight, 'intelligence'), val(s0, 'intelligence'), 'and never 지능 (7 levels went there before)');
  const mage = growStats({ ...g, wizardStart: '마탑 탈주 견습생' }, s0, 2).session;
  assert.equal(val(mage, 'intelligence') - val(s0, 'intelligence'), 5, 'the runaway mage grows 지능');
  assert.equal(val(mage, 'strength'), val(s0, 'strength'));
  const rookie = { ...g, wizardStart: '신입 모험가' }, both = growStats(rookie, s0, 2).session;
  for (const k of ['strength', 'intelligence', 'agility']) assert.equal(val(both, k) - val(s0, k), 2, 'the new adventurer grows every way: ' + k);
  assert.ok(heroFits(rookie, s0)('견습 마법 지팡이', 'weapon') && heroFits(rookie, s0)('낡은 롱소드', 'weapon'), 'and may take a staff or a sword');
  assert.ok(!heroFits({ ...g, wizardStart: '몰락 기사 가문의 후계자' }, s0)('견습 마법 지팡이', 'weapon'));
  assert.equal(val(growStats({ ...g, wizardStart: '몰락 기사 가문의 후계자' }, { ...s0, statPoints: 4 }, 1).session, 'strength') - val(s0, 'strength'), 7, 'points an older save left unplaced are placed too');
  const s = { ...s0, level: 8, hp: 200 }, odds = (lv: number) => fightOdds(g, s, foeCombat({ npc: '해골 병사', monster: true }, 3, lv));
  assert.ok(odds(4).ratio > odds(8).ratio && odds(8).ratio > odds(12).ratio);
  assert.ok(odds(4).power < odds(12).power);
  // The two 전투력 compare the way the fight goes: the side shown stronger wins most of the time (Lv.18 read 1,109 vs 2,370 in a won fight).
  // Lv.16, not 14: with 투지 the Lv.8 knight wins about half the Lv.14 fights (2026-11-20).
  for (const lv of [4, 16]) { const o = odds(lv); assert.equal(o.mine > o.power, o.winRate > 0.5, `Lv.${lv}: 나 ${o.mine} 적 ${o.power} 승률 ${o.winRate}`); }
  assert.ok(playerPower(g, spendStat(g, { ...s, statPoints: 1 }, growthFields(g)[0].id)) >= playerPower(g, s));
});
// One 전투력 ladder (user 2026-12-03): the higher figure mostly wins, and the final boss is an even fight for the Lv.100 ladder hero.
// The final boss is an even fight for the Lv.95 ladder hero (user 2026-12-04: 보스 투력 좀 약하게; it was Lv.100).
test('전투력 stands both sides on one ladder; the final boss is an even fight at Lv.95', async () => {
  const { ladderHero, foePower, fightSim, finalBoss } = await import('../app/_lib/game/core');
  const g = games[0], boss = finalBoss(g)!, hero = ladderHero(g, 95), c = foeCombat({ npc: boss, monster: true, level: 100 }, 10, 100, true, g);
  const win = fightSim(g, hero, c).win;
  assert.ok(win > 0.4 && win < 0.6, `Lv.95 vs ${boss}: ${win}`);
  assert.ok(Math.abs(playerPower(g, hero) / foePower(g, c) - 1) < 0.15, 'an even fight reads as about equal 전투력');
  const knight = ladderHero(g, 30);
  for (const lv of [20, 45]) { const foe = foeCombat({ npc: '해골 병사', monster: true }, 3, lv, false, g); assert.equal(playerPower(g, knight) > foePower(g, foe), fightSim(g, knight, foe).win > 0.5, `Lv.30 vs Lv.${lv}`); }
});
// 투지 (user 2026-11-20: the knight never spent mana): a fighter's mana fills by fighting and, full, becomes a 필살기.
test('a fighter\'s mana is 투지: filled by fighting, spent on a sure-hit finisher', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, knight = gameOf(t0.gameId), g = { ...knight, wizardStart: '신입 모험가' } as Game;
  const s = { ...structuredClone(t0.session), level: 8, hp: 200, equipped: {}, mode: 'combat' } as Session;
  const fight = foeCombat({ npc: '해골 병사', monster: true }, 3, 8);
  // The knight (a fighter-only start) has no mana at all, so no 투지 or 필살기 (user 2026-11-23).
  assert.equal(knight.wizardStart, '몰락 기사 가문의 후계자');
  assert.ok(maxManaOf(knight, s) === 0 && !gritOf(knight, s), 'the knight has no mana');
  assert.ok(gritOf(g, s), 'a hero with no staff fights on 투지');
  const step = (x: Session) => autoBattleStep(g, { ...x, combat: { ...fight, ...x.combat, round: Math.max(1, x.combat?.round || 0), lethal: true } });
  const max = maxManaOf(g, s);
  let x: Session = { ...s, mana: 0, combat: { ...fight, lethal: true } }, rose = false;
  for (let k = 0; k < 6 && !x.combat?.result; k++) { const before = x.mana || 0; x = step(x); rose ||= (x.mana || 0) > before; }
  assert.ok(rose, '투지 never rose in a fight');
  // Blows in a row fill it faster, and the log says so.
  let streak = false;
  for (let i = 0; i < 40 && !streak; i++) { let y: Session = { ...s, mana: 0, combat: { ...fight, lethal: true } }; for (let k = 0; k < 6 && !y.combat?.result; k++) y = step(y); streak = y.log.some(l => /연속 \d회 — 마나 \+\d+/.test(l)); }
  assert.ok(streak, 'no faster fill for a run of blows');
  const full = step({ ...s, mana: max, combat: { ...fight, lethal: true } });
  assert.ok(full.log.some(l => l.includes(`필살기 「${finisherOf(g)}」`)) && full.combat?.last?.finisher === finisherOf(g) && full.log.some(l => l.includes('필살기 명중')), 'no finisher at full 투지');
  assert.ok((full.mana || 0) < max, 'the finisher did not spend 투지');
  // Out of a fight 투지 stays where it is (a caster's mana comes back by itself).
  const r = run({ ...t0, session: { ...structuredClone(t0.session), mode: undefined, mana: 3 } as unknown as Session });
  assert.equal(r.session.mana, 3);
});

test('the public beta has one daily AI budget for everyone once signed in; local play is never limited', async () => {
  process.env.BETA_DATA_DIR = require('node:fs').mkdtempSync(path.join(require('node:os').tmpdir(), 'beta-'));
  const { aiAllowed, CALLS_PER_DAY } = await import('../app/_lib/beta');
  const { signInWith } = await import('../app/_lib/beta-accounts');
  const signed = await signInWith('kakao', '1', '가', '') as { token: string };
  const req = (ip?: string, token = signed.token) => new Request('http://x/api/gm', { headers: { ...(ip ? { 'cf-connecting-ip': ip } : {}), cookie: `crpg-session=${token}` } });
  assert.equal(await aiAllowed(req('6.6.6.6', '')), false, 'not signed in');
  assert.ok(await aiAllowed(req('7.7.7.7'), false) && await aiAllowed(req('7.7.7.7'), false), 'the scene-writing half is not counted');
  // Five testers behind one office address were stopped together at 400 calls (2026-11-20): no per-address cap any more.
  for (let i = 0; i < 500; i++) assert.ok(await aiAllowed(req('9.9.9.9')), 'one address: call ' + i);
  for (let i = 500; i < CALLS_PER_DAY; i++) await aiAllowed(req('9.9.9.' + (i % 50)));
  assert.equal(await aiAllowed(req('8.8.8.8')), false, 'the whole beta over its day');
  assert.ok(await aiAllowed(req()), 'local');
});

test('each signed-in beta player gets 500 turns in all and no daily cap, remembered on disk, and seats are the accounts (200)', async () => {
  const dir = process.env.BETA_DATA_DIR!;
  const { turnBlock, TURNS_REPLY, LOGIN_REPLY, FREE_CALLS } = await import('../app/_lib/beta');
  const { signInWith, MAX_ACCOUNTS, DEFAULT_TURNS, listAccounts, updateAccount } = await import('../app/_lib/beta-accounts');
  const req = (token = '') => new Request('http://x/api/gm', { headers: { 'cf-connecting-ip': '5.5.5.5', cookie: `crpg-session=${token}` } });
  assert.equal(await turnBlock(req()), LOGIN_REPLY, 'a visitor not signed in plays no turn');
  const a = await signInWith('kakao', '100', '가', 'aaaaaaaaaaaa') as { token: string; pid: string };
  assert.equal(a.pid, 'aaaaaaaaaaaa', 'the save made before signing in carries over');
  assert.equal(DEFAULT_TURNS, 500);
  for (let i = 0; i < 250; i++) assert.equal(await turnBlock(req(a.token)), undefined, 'no daily cap: past the old 200');
  const usedOf = (pid: string) => { try { return JSON.parse(readFileSync(path.join(dir, 'turns', pid + '.json'), 'utf8')).used || 0; } catch { return 0; } };
  assert.equal(usedOf('aaaaaaaaaaaa'), 250, 'turns kept on disk');
  assert.equal((await signInWith('kakao', '100', '가', 'zzzzzzzzzzzz') as { pid: string }).pid, a.pid, 'the same account on the next sign-in, from another browser');
  const b = await signInWith('kakao', '200', '나', '') as { token: string, pid: string };
  assert.equal(await turnBlock(req(b.token)), undefined, 'another player has their own day');
  // Calls the game makes on its own after a turn (choices drawn again) are free, FREE_CALLS per counted turn.
  const used = () => usedOf(b.pid);
  for (let i = 0; i < FREE_CALLS; i++) assert.equal(await turnBlock(req(b.token), true, true), undefined);
  assert.equal(used(), 1, 'redraws after a turn are not turns');
  await turnBlock(req(b.token), true, true);
  assert.equal(used(), 2, 'past FREE_CALLS a follow-up counts (the flag comes from the page)');
  // A turn is counted when its writing starts; the bookkeeping after it is free, and so is one retry of the same action
  // (audit 2026-11-23: the writing alone cost nothing and could be sent again and again).
  const c = await signInWith('kakao', '300', '다', '') as { token: string; pid: string }, usedC = () => usedOf(c.pid);
  const play = async (action: string) => { await turnBlock(req(c.token), true, false, 'write', action); await turnBlock(req(c.token), true, false, 'fill', action); };
  await play('수레 자국을 살핀다');
  assert.equal(usedC(), 1, 'writing + bookkeeping: one turn');
  await play('수레 자국을 살핀다');
  assert.equal(usedC(), 1, 'the same action again (a reload, an error): free once');
  await play('수레 자국을 살핀다');
  assert.equal(usedC(), 2, 'and only once');
  for (let i = 0; i < 3; i++) await turnBlock(req(c.token), true, false, 'write', '글만 반복 ' + i);
  assert.equal(usedC(), 5, 'writing alone, sent again and again, counts every time');
  await turnBlock(req(c.token), true, false, '', '검을 휘두른다');
  assert.equal(usedC(), 6, 'a fight call (no writing) counts as before');
  // Saves through the tunnel (audit 2026-11-23): only the signed-in account's own play save, for a game that exists, up to 2MB.
  const root = process.cwd(), saveDir = require('node:fs').mkdtempSync(path.join(require('node:os').tmpdir(), 'saves-'));
  require('node:fs').mkdirSync(path.join(saveDir, 'saves'));
  require('node:fs').writeFileSync(path.join(saveDir, 'saves', 'games.json'), JSON.stringify([{ id: 'g1' }]));
  process.chdir(saveDir);
  try {
    const saves = await import('../app/api/saves/[key]/route');
    const put = (key: string, token: string, body = '{"log":[]}') => saves.PUT(new Request('http://x/api/saves/' + key, { method: 'PUT', body, headers: { 'cf-connecting-ip': '5.5.5.5', cookie: `crpg-session=${token}` } }), { params: Promise.resolve({ key }) }).then(r => r.status);
    assert.equal(await put(`session-g1-${c.pid}`, c.token), 200, 'own save: kept');
    assert.equal(await put(`session-g1-${c.pid}`, ''), 401, 'not signed in: refused');
    assert.equal(await put(`session-g1-${b.pid}`, c.token), 403, "someone else's save: refused");
    assert.equal(await put(`session-zz9-${c.pid}`, c.token), 403, 'a game that does not exist: refused');
    assert.equal(await put(`session-g1-${c.pid}`, c.token, JSON.stringify({ log: ['가'.repeat(700_000)] })), 413, 'over 2MB as received: refused');
    assert.deepEqual(require('node:fs').readdirSync(path.join(saveDir, 'saves')).sort(), ['game-ids.json', 'games.json', `session-g1-${c.pid}.json`]);
  } finally { process.chdir(root); require('node:fs').rmSync(saveDir, { recursive: true, force: true }); }
  await updateAccount((await listAccounts()).find(x => x.pid === b.pid)!.id, { limit: 3 });
  await turnBlock(req(b.token)); await turnBlock(req(b.token));
  assert.equal(await turnBlock(req(b.token), false), TURNS_REPLY, 'all turns used up');
  for (let i = (await listAccounts()).length; i < MAX_ACCOUNTS; i++) await signInWith('google', String(i), '', '');
  assert.ok('error' in await signInWith('kakao', '999', '', ''), 'seats full: a newcomer is turned away');
  assert.ok('token' in await signInWith('kakao', '200', '나', ''), 'a member still signs in');
});

test('beta dashboard: stuck after 10 turns on one goal, gone after 24h, bugs from errors, broken lines and feedback', async () => {
  const { betaReport, stuckReasons } = await import('../app/_lib/beta-report');
  const now = Date.parse('2026-11-20T12:00:00Z'), ago = (h: number) => new Date(now - h * 3_600_000).toISOString();
  const acts = (n: number, a = (i: number) => `플레이어: 길을 살핀다 ${i}`) => Array.from({ length: n }, (_, i) => a(i));
  const base = { gameId: 'g1', x: 0, y: 0, hp: 10, roll: null, suggestedActions: ['가기'] } as unknown as Session;
  const s = (log: string[], extra: Partial<Session> = {}) => ({ ...base, log, ...extra }) as Session;
  assert.deepEqual(stuckReasons(s(['프롤로그: 시작', '시스템: 새 목표 — 늑대', ...acts(9)])), [], '9 turns is fine');
  assert.match(stuckReasons(s(['프롤로그: 시작', '시스템: 새 목표 — 늑대', ...acts(10)])).join(), /10턴째/);
  assert.deepEqual(stuckReasons(s([...acts(12), '시스템: 목표 완료 — 늑대', ...acts(2)])), [], 'counted from the last goal change');
  assert.match(stuckReasons(s(['프롤로그', ...acts(3, () => '플레이어: 문을 연다!')])).join(), /같은 행동/);
  assert.match(stuckReasons(s(['프롤로그', '플레이어: 간다'], { suggestedActions: [] })).join(), /선택지/);
  assert.deepEqual(stuckReasons(s(['프롤로그', '플레이어: 간다'], { suggestedActions: [], mode: 'talk' })), [], 'a talk has its own choices');

  const ev = (pid: string, h: number, kind: string, extra = {}) => ({ at: ago(h), kind, pid, ip: '1.1.1.1', country: 'KR', ua: 'x', ...extra });
  const report = betaReport([
    ev('aaaaaaaaaaaa', 30, 'visit'), ev('aaaaaaaaaaaa', 29, 'turn', { action: '간다' }),
    ev('bbbbbbbbbbbb', 2, 'visit'), ev('bbbbbbbbbbbb', 1, 'error', { where: 'gm', message: 'boom' }),
    ev('bbbbbbbbbbbb', 1, 'feedback', { text: '선택지가 안 나와요', gameId: 'g1' }),
  ], [
    { gameId: 'g1', pid: 'aaaaaaaaaaaa', session: s(['프롤로그', '시스템: 새 목표 — 늑대', '플레이어: 간다']) },
    { gameId: 'g1', pid: 'bbbbbbbbbbbb', session: s(['프롤로그', '시스템: 새 목표 — 늑대', ...acts(11), '시스템: AI 요청 실패', '시스템: 오늘 이용할 수 있는 양을 모두 사용했습니다.']) },
  ], [{ id: 'g1', name: '서울' }], new Set(), now);
  assert.deepEqual([report.summary.dropped, report.summary.stuck, report.summary.unread], [1, 1, 1]);
  assert.equal(report.drop.byTurns.find(([l]) => l === '1~10턴')![1], 1, 'a left after one turn');
  assert.equal(report.stuck[0].pid, 'bbbbbbbbbbbb');
  // Play time: turns 2 and 3 minutes apart count, a 2-hour break counts as a minute.
  const timed = betaReport([ev('cccccccccccc', 3, 'turn'), ev('cccccccccccc', 3 - 2 / 60, 'turn'), ev('cccccccccccc', 3 - 5 / 60, 'turn'), ev('cccccccccccc', 1, 'turn')], [], [], new Set(), now).players[0];
  assert.deepEqual([timed.playMinutes, timed.turns], [7, 4]);
  assert.deepEqual(report.bugs.map(b => b.source).sort(), ['기록', '서버', '의견'], 'the usage limit line is not a bug');
  // A stretch on one goal shows from the turn records with its cause, even after the save started over (승우, 2026-11-23).
  const knight = turns.find(x => x.name.includes('다이어울프'))!, kg = gameOf(knight.gameId), goal = '엘프와 변경백가가 부딪치기 전에 사태 수습하기';
  const at = (log: string[]) => ({ at: ago(3), gameId: kg.id, pid: 'dddddddddddd', session: { ...structuredClone(knight.session), quests: [goal], focus: goal, focusAt: 0, delivered: [], log } as Session });
  const records = [at(['시스템: 새 목표 — ' + goal, ...acts(4)]), at(['시스템: 새 목표 — ' + goal, ...acts(12)])];
  const stuck = betaReport([], [], [kg], new Set(), now, records).bugs.filter(b => b.source === '막힘');
  assert.equal(stuck.length, 1, 'one stretch, told once');
  assert.match(stuck[0].message, /12턴째 제자리 — 원인: 1\/5단계/);
  // A job taken on the side neither restarts the count nor reads as getting past it (이현욱's 구울 beside 바레나);
  // the goal ending does, but starting over does not (승우).
  const side = { ...at([...records[1].session.log, '시스템: 새 목표 — 묘지 구울 퇴치하기', ...acts(3)]), at: ago(2) };
  side.session.runId = records[1].session.runId;
  const report2 = (later: typeof side[]) => betaReport([], [], [kg], new Set(), now, [...records, ...later]).bugs.filter(b => b.source === '막힘').map(b => b.message);
  assert.match(report2([side]).join(), /15턴째 제자리 — /, 'the side job kept counting');
  const ended = { ...side, at: ago(1), session: { ...side.session, quests: ['묘지 구울 퇴치하기'], focus: undefined, log: [...side.session.log, '시스템: 목표 완료 — ' + goal] } };
  assert.match(report2([side, ended]).join(), /\(이후 풀림\)/);
  assert.doesNotMatch(report2([{ ...ended, session: { ...ended.session, runId: 'another' } }]).join(), /이후 풀림/, 'a new playthrough is not getting past it');
});

// The 2026-11-19 alpha playtest (100 turns), replayed from its own recorded turns.
// The line the writer names when it marks the current goal's next beat (a bare [단계 완료] names nothing since G3).
const nextLine = (g: Game, s: Session) => goalPath(g, currentGoalOf(s), s).find(x => !x.startsWith('이미 일어남:'))!.replace(/ \(지면: .*\)$/, '');
const playtest = (n: string) => { const x = turns.find(t => t.name.includes(n)); assert.ok(x, `fixture missing: ${n}`); return x!; };
const replay = (x: Turn, s = x.session) => applyReply(gameOf(x.gameId), structuredClone(s), structuredClone(x.data), x.message, x.ctx || {});

test('playtest 1119: the numbers are the game\'s (no second hit after a won fight, no echoed damage, no clawed-back reward)', () => {
  const skel = playtest('해골 병사 win'), after = replay(skel).session;
  assert.ok(after.hp >= skel.session.hp && !after.dead, 'the fight already took its 68; the scene after it does not take it again');
  const talk = playtest('echoing the last fight');
  assert.ok(replay(talk).session.hp >= talk.session.hp, 'a talk does not repeat the last fight\'s -11');
  const claw = playtest('taken back'), r = replay(claw).session;
  // Fame is the writer's [명성] as written (2026-12-01): the game no longer zeroes it.
  assert.equal(r.reputation, (claw.session.reputation || 0) + Number(claw.data.reputationDelta), 'fame moves as the reply says');
  // Gold is the bookkeeper's call (user 2026-11-26), read as moves with the scene's words; the history's paid +40 is no move of this scene.
  assert.equal(goldOf({ goldMoves: [] }, ''), 0);
  assert.equal(goldOf({ goldMoves: [{ from: '주인공', to: '핍', amount: 3, words: '3골드를 받고 종이를 펼친다' }] }, '네, 여관에서 물어볼게요. 좋아. 난 이만 갈게.'), 0, 'money paid in an earlier line is not paid again');
  assert.equal(goldOf({ goldMoves: [{ from: '리오네 아스크', to: '주인공', amount: 10, words: '약속한 사례야.' }] }, '(주머니를 건네며) 약속한 사례야!'), 10, 'a reward the hero takes comes in ("10골드면 돼요" had taken 10 out)');
  assert.equal(goldOf({ goldMoves: [{ from: '주인공', to: '핍', amount: 3, words: '3골드 드릴게요' }] }, '좋아요, 3골드 드릴게요.'), -3);
  assert.equal(goldOf({ goldMoves: [{ from: '주인공', to: '핍', amount: 3, words: '' }] }, '3골드 드릴게요'), 0, 'a move with no words from the scene is not read from it');
  assert.equal(goldOf({ goldDelta: -40 }, ''), -40, 'older replies still read');
  assert.equal(goldOf({ goldDelta: -5000 }, '', 67), -questStakes('decisive', 67).gold, 'capped at the biggest goal pay for the level');
  assert.equal(goldOf({ goldDelta: -1500 }, '', 67), -1500, 'a Lv.67 hero paying 1500 is no longer cut to -1000');
  const early = playtest('gold -2');
  const pay = playtest('pays 3 gold');
  assert.equal(replay(pay).session.characterGold, (pay.session.characterGold ?? 0) - 3, 'paid in the player\'s own words');
  const g = gameOf(skel.gameId), failed = { ...structuredClone(skel.session), lastCheck: { success: false } as unknown as Session['lastCheck'] };
  assert.equal(fightEdge(g, failed, '해골 병사').hp, failed.hp, 'a failed roll costs its HP once, not again when the fight starts');
});

test('playtest 1119: a decision is the scene writer job to offer and to mark done, and the story\'s fight comes where it waits', () => {
  const dec = playtest('follows the footprints'), g = gameOf(dec.gameId), q = '엘프와 변경백가가 부딪치기 전에 사태 수습하기';
  const r = replay(dec).session;
  // The writer's own choices stand, with where each goes: the game no longer puts the options' words in their place (2026-11-30).
  const own = applyReply(g, structuredClone(r), { text: '【그림우드 · 낮】 결정할 때다.', choices: ['왕궁으로 가서 테오도라에게 원본을 넘긴다.', '숲을 살핀다'], goes: { '왕궁으로 가서 테오도라에게 원본을 넘긴다.': '왕궁' } } as never, '주위를 본다').session;
  assert.deepEqual(own.suggestedActions, ['왕궁으로 가서 테오도라에게 원본을 넘긴다.', '숲을 살핀다'], 'the writer choices, not the options');
  assert.equal(own.choiceDest?.['왕궁으로 가서 테오도라에게 원본을 넘긴다.'], '왕궁', 'and where it read each goes');
  // Picking it counts when the bookkeeper reads the scene as that decision (stepDone), not by the option's words (user 2026-11-26).
  // The decision counts when the writer marks it ([단계 완료]), and the goal closes only by its [끝남] (user 2026-12-01).
  const picked = applyReply(g, structuredClone(r), { text: '【그림우드 · 낮】 당신이 결정을 내립니다.', choices: ['숲을 나선다'], stepDone: [nextLine(g, r)] }, '결정한다').session;
  assert.equal((picked.delivered || []).length, (r.delivered || []).length + 1, 'the decision the writer marked is told');
  assert.ok(!picked.log.some(l => l.startsWith('시스템: 목표 완료 — ' + q)), 'no goal closes without [끝남]');
  const tower = playtest('in 회색 탑');
  assert.ok(storyFights(g, tower.session).some(f => f.foe === '심연의 사도 광신도'), 'the next step\'s fight waits in the tower');
  // It comes when the bookkeeper reads it attack (ambush), not by the place name (user 2026-11-26).
  const quiet = applyReply(g, structuredClone(tower.session), { text: '【회색 탑 폐허 · 밤】 바람이 분다.', choices: ['안으로 들어간다'] }, '주위를 살핀다').session;
  assert.equal(quiet.threat, undefined, 'the game sets no fight of its own');
  const hit = applyReply(g, structuredClone(tower.session), { text: '【회색 탑 폐허 · 밤】 광신도들이 덤벼든다.', choices: [], ambush: '심연의 사도 광신도' }, '주위를 살핀다').session;
  assert.equal(hit.threat?.npc, '심연의 사도 광신도', 'the fight the bookkeeper read');
  // Right after a fight too (권민재 2026-11-30: the scene after the 머맨 wrote the 바다뱀 attacking, no fight came, no choices).
  const after = (foe: string) => applyReply(g, structuredClone(tower.session), { text: '【회색 탑 폐허 · 밤】 쓰러진 적 너머에서 덤벼든다.', choices: [], ambush: foe }, '전투 결과: 5합의 공방 끝에 해골 병사를 쓰러뜨려 전투에서 이겼다.').session;
  assert.equal(after('심연의 사도 광신도').threat?.npc, '심연의 사도 광신도', 'the story foe comes right after a fight');
  // The game no longer judges the scene AI's fight (user 2026-11-30): any foe it writes attacking is fought.
  assert.equal(after('해골 병사').threat?.npc, '해골 병사', 'the scene AI\'s fight opens as written');
});

test('playtest 1119: a won fight closes no goal by itself; the writer does in the scene after (user 2026-12-01)', () => {
  const won = playtest('goal ends on the win'), g = gameOf(won.gameId);
  const settled = applyReply(g, structuredClone(won.session), {}, '전투 결과:', { settle: true });
  assert.equal(settled.questClear, undefined, 'a win alone closes nothing');
  assert.ok(!settled.session.log.slice(won.session.log.length).some(l => l.startsWith('GM:')), 'nothing is written when settling');
  const goal = questsOf(won.session).find(x => x.includes('장물 거래'))!;
  const after = applyReply(g, settled.session, { text: '【진흙 골목 · 낮】 장물 거래가 끝났다.', choices: [], completedQuests: [goal] }, '전투 결과: 이겼다').session;
  assert.ok(after.log.some(l => l.startsWith('시스템: 목표 완료 — ' + goal)), 'the writer closes it');
});

// Whether the foe comes after the fleeing hero is the writer's (user 2026-12-01): the game no longer holds it back.
test('playtest 1119: the story\'s fight stays told after the hero flees it', () => {
  const tower = playtest('in 회색 탑'), g = gameOf(tower.gameId), foe = '심연의 사도 광신도';
  const fled = { ...tower.session, log: [...tower.session.log, `시스템: 도망 성공 — ${foe}에게서 벗어났습니다.`] };
  assert.ok(storyFights(g, fled).some(f => f.foe === foe), 'the writer still knows it');
});

test('inventory clean-up sells unworn gear by grade, never tools, potions or the prologue ring', () => {
  const g = { ...games[0], wizardMain: '잿빛 문장의 기사' } as Game;
  const s = { ...structuredClone(playtest('해골 병사 win').session), inventory: ['낡은 롱소드', '녹슨 단검', '회복 물약', '잿빛 갈매기 인장 반지', '은 반지'], equipped: { weapon: '낡은 롱소드' }, characterGold: 10,
    itemInfo: { '낡은 롱소드': { grade: 0, kind: 'weapon' }, '녹슨 단검': { grade: 0, kind: 'weapon' }, '회복 물약': { grade: 0, kind: 'item' }, '잿빛 갈매기 인장 반지': { grade: 0, kind: 'item' }, '은 반지': { grade: 1, kind: 'accessory' } } } as Session;
  assert.deepEqual(junkOf(g, s), ['녹슨 단검', '은 반지']);
  const sold = sellJunk(g, s);
  assert.deepEqual(sold.inventory, ['낡은 롱소드', '회복 물약', '잿빛 갈매기 인장 반지']);
  assert.equal(sold.characterGold, 10 + 5 + 15);
});

test('reward gear fits the hero who started: staffs and robes for the mage, weapons for the knight', async () => {
  const { gearName, fitsHero, isStaff, isRobe } = await import('../app/_lib/items');
  for (let i = 0; i < 40; i++) {
    const mage = gearName('fantasy', 'weapon', (i % 4) as 0 | 1 | 2 | 3, () => false, Math.random, fitsHero(true));
    const knight = gearName('fantasy', 'weapon', (i % 4) as 0 | 1 | 2 | 3, () => false, Math.random, fitsHero(false));
    if (mage?.kind === 'weapon') assert.ok(isStaff(mage.name), mage.name);
    if (knight?.kind === 'weapon') assert.ok(!isStaff(knight.name), knight.name);
    const coat = gearName('fantasy', 'armor', (i % 4) as 0 | 1 | 2 | 3, () => false, Math.random, fitsHero(false));
    if (coat?.kind === 'armor') assert.ok(!isRobe(coat.name), coat.name);
  }
});

test('a roll costs the body or a person, never gold or things; it pays no loot', () => {
  const g = { ...games[0], wizardMain: '잿빛 문장의 기사' } as Game;
  const s = { ...structuredClone(playtest('해골 병사 win').session), characterGold: 100, reputation: 200, inventory: ['회복 물약', '낡은 롱소드'], equipped: { weapon: '낡은 롱소드' }, itemInfo: { '회복 물약': { grade: 0, kind: 'item' } },
    relationships: [{ id: 'r1', name: '레지나 발트', affection: 20, relation: '지인' }] } as unknown as Session;
  const c = (failure: string, success = '') => ({ weight: 'normal' as const, dc: 12, failure, success });
  const money = rollOutcome(g, s, c('뇌물이 통하지 않아 돈만 날린다'), false);
  assert.ok(money.kind === 'body' && money.hp > 0, JSON.stringify(money));
  const person = rollOutcome(g, s, { ...c('레지나 발트의 신뢰가 흔들린다'), person: '레지나 발트' }, false);
  assert.deepEqual([person.kind, person.person?.name, person.person?.by, person.hp], ['person', '레지나 발트', -10, 0]);
  const nobody = rollOutcome(g, { ...s, relationships: [] }, c('누군가의 신뢰를 잃는다'), false);
  assert.ok(nobody.kind === 'body' && nobody.hp > 0, 'no one to lose: the body pays');
  const win = rollOutcome(g, s, c('', '자물쇠가 부서지며 기록실 문이 열린다'), true);
  assert.deepEqual([win.hp, win.label], [0, ''], 'a broken lock pays no gear');
});
test('playtest 1120: relations', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const r = { id: 'x', name: '에드리아 하르트', relation: '초면', affection: 30 };
  assert.equal(relationOf(g, [], r), '지인', 'met before: no longer 초면');
  assert.equal(relationOf(g, [], { ...r, affection: 45 }), '지인', 'goodwill no longer rewrites the word (G2)');
  assert.equal(relationOf(g, [], { ...r, relation: '의뢰인' }), '의뢰인', 'the writer\'s word stays');
  assert.equal(relationOf(g, ['에드리아 하르트'], r), '동료');
});
test('a met person is one the hero met, and a job taken in a talk is a goal', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId), goal = '변경 기사단 입단 시험 통과하기';
  const s = { ...structuredClone(t0.session), quests: [goal], focus: goal, focusAt: 0, delivered: [], mode: 'talk', talkNpc: '에드리아 하르트', log: ['시스템: 새 목표 — ' + goal, '시스템: 에드리아 하르트와 대화를 시작했습니다.'] } as Session;
  assert.equal(metNames({ ...s, mode: undefined, talkNpc: undefined, relationships: [{ id: 'x', name: '핍', relation: '초면', affection: 0 }], metNpcs: [], party: [] }).length, 0, 'a relationship row the bookkeeper made is not meeting');
  // 레지나 with the exam still open: her own story's first beat is what she says, not an errand made up on the spot (박재유, 2026-11-23).
  const said = ['대화-NPC: {"name":"레지나 발트","line":"무슨 용건이죠?"}', '대화-나: 일손이 필요하다면 돕겠습니다.'];
  const regina = { ...s, talkNpc: '레지나 발트', log: ['시스템: 새 목표 — ' + goal, '시스템: 레지나 발트와 대화를 시작했습니다.', ...said] };
  // The hero takes her job: named as the writer's jobs list words it, it is her story's goal (2026-12-01: the writer names it).
  const took = applyReply(g, { ...regina, log: [...regina.log, '대화-나: 네, 창고와 부엌을 정리하겠습니다.'] }, { line: '좋아요. 끝나면 알려 주세요.', endTalk: true, nextAction: '창고와 부엌을 정리한다', task: '레지나를 도와 성채 살림 거들기', addQuests: [], choices: [] }, '네, 창고와 부엌을 정리하겠습니다.').session;
  assert.ok(questsOf(took).includes('레지나를 도와 성채 살림 거들기'), questsOf(took).join());
});
test('playtest 1120b: the escort fight is told, income named in the deal, gear swaps said', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const goal = '기사단의 세금 마차를 사레타까지 호송하기';
  const map = (g.maps || []).find(m => m.pins.some(p => p.name === '사레타'))!, pin = map.pins.find(p => p.name === '사레타')!;
  const s0 = { ...structuredClone(t0.session), mode: undefined, talkNpc: undefined, threat: undefined, mapId: map.id, pinId: pin.id, scenePlace: undefined, quests: [goal], focus: goal, focusAt: 0, task: undefined, delivered: [] as string[], characterGold: 100, log: ['시스템: 새 목표 — ' + goal] } as Session;
  assert.ok(storyFights(g, s0).some(f => f.foe === '고블린 약탈대'), 'the escort fight is told to the scene AI wherever the hero is');
  const town = applyReply(g, structuredClone(s0), { text: '【사레타 · 낮】 고블린들이 마차를 덮친다.', choices: [], ambush: '고블린 약탈대' }, '마차를 지킨다').session;
  assert.equal(town.threat?.npc, '고블린 약탈대', 'the story foe the bookkeeper read comes in a town too');
  // Once the writer marks the fight done it is no longer told (the game doesn't read the win from the log).
  const won = { ...s0, delivered: [storyFights(g, s0).find(f => f.foe === '고블린 약탈대')!.then] };
  assert.ok(!storyFights(g, won).some(f => f.foe === '고블린 약탈대'));
  const sold = applyReply(g, s0, { text: '【사레타 · 낮】 카시아가 동전을 건넨다.', goldDelta: 25, choices: [] }, '운송표 원본을 25골드에 넘긴다').session;
  assert.equal(sold.characterGold, 125, 'income the player named');
  const geared = { ...s0, equipped: { weapon: '낡은 롱소드' }, inventory: ['낡은 롱소드', '좋은 검'], itemInfo: { '낡은 롱소드': { grade: 1, kind: 'weapon' }, '좋은 검': { grade: 3, kind: 'weapon' } } } as Session;
  assert.match(bestGear(g, geared).log.at(-1) || '', /장비 교체 — 낡은 롱소드 → 좋은 검/);
});
test('the story duel, won or lost, goes on its own way once the writer marks it (바레나, 2026-11-20)', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const goal = '검은 돛 선장 바레나와 담판 짓기';
  const [challenge, duel] = goalPath(g, goal).map(l => l.split(' → ')[1].replace(/ \(지면: .*\)$/, ''));
  assert.match(goalPath(g, goal)[1], /\(지면: .*배짱/, 'the writer sees the losing way too');
  const dared = { ...structuredClone(t0.session), mode: undefined, talkNpc: undefined, quests: [goal], focus: goal, delivered: [challenge, duel], log: ['시스템: 새 목표 — ' + goal] } as Session;
  // Which way it went is the writer's [단계 완료: 줄 | 실제로는: …] (beatNotes), not the game reading the log.
  const lose = goalPath(g, goal)[1].match(/\(지면: (.*)\)$/)![1];
  const lost = { ...dared, beatNotes: { [duel]: lose } };
  const told = goalPath(g, goal, lost);
  assert.ok(told.every(x => x.startsWith('이미 일어남:')) && /배짱/.test(told[1]), 'the losing way is what happened');
  const won = { ...dared, log: [...dared.log, '전투: 승리 — 바레나를 쓰러뜨렸다'] };
  assert.match(goalPath(g, goal, won)[1], /명령서대로/);
});

// 4th test (2026-11-23): 아스테른's own death wording slipped past the rule rewrite and the writer declared the hero dead.
test('every death rule wording becomes the no-death rule, and the next rule stays', () => {
  const asteln = '불가능한 행동은 시도로만 받아들인다. 사망: 몬스터나 적대한 상대와의 싸움에서 HP가 0이 되면 죽음이며 게임이 끝난다. 플레이어가 먼저 건 평범한 다툼에서 지면 빈사(HP 1)로 살아남는다.\n\n## [판정과 전투]';
  assert.equal(alignEngineRules(asteln), `불가능한 행동은 시도로만 받아들인다. ${DEATH_RULE}\n\n## [판정과 전투]`);
  const older = '사망: 치명적 상황이 곧 죽음은 아니다. HP가 0이 되고 구원의 여지가 없으면 죽음을 서술하고 게임을 끝낸다. 판정: D20은 필요할 때만.';
  assert.equal(alignEngineRules(older), `${DEATH_RULE} 판정: D20은 필요할 때만.`);
  assert.doesNotMatch(alignEngineRules(readFileSync(path.join(root, 'tests', 'fixtures', 'game.json'), 'utf8')), /게임이 끝난다|게임을 끝낸다/);
});
test('each quest step ends on what its name says (review 2026-11-26)', () => {
  const g = games[0], merc = { ...games[0], wizardMain: '바다 건너온 용병' } as Game;
  const left = (game: Game, q: string, log: string[] = [], delivered: string[] = []) => goalPath(game, q, { ...structuredClone(turns[0].session), quests: [q], focus: q, delivered, log: ['시스템: 새 목표 — ' + q, ...log] } as Session).filter(x => !x.startsWith('이미'));
  // 결투 대리인: picking how to handle the ring no longer wins the duel; the duel is fought with 우르술라.
  const duel = '왕궁 외성 결투장에서 명예 결투 치르기', ring = left(g, duel);
  assert.equal(ring.length, 4);
  assert.match(ring[2], /우르술라 쓰러뜨리기/);
  assert.equal(findFoe('fantasy', '우르술라'), undefined, 'a person: fought as a duel (duelBeat), win or lose');
  // 사역마: brought back to 리오네.
  assert.match(left(g, '리오네의 고양이 사역마 찾아오기').slice(-1)[0], /리오네 아스크와 이야기하기/);
  // 무투회 예선: the bouts are a fight with a story-only foe that never ambushes anyone.
  assert.match(left(merc, '아스테라 축일 무투회 예선 통과하기')[1], /세라핀 쓰러뜨리기/, 'a bout with 세라핀, fought as a duel');
  // 호위: the first step is the goblin fight, named so; 레븐홀트 is reached in the next one.
  assert.equal(left(merc, '레븐홀트로 가는 오틸리에의 상단을 고블린 약탈대에게서 지키기').length, 2);
});


test("a writer's hidden answer is taken out of the text and kept, one per thing", () => {
  const w = takeSettled('낱장을 펼칩니다.\n---\n1. 장부를 본다\n[정함: 낱장 — 생존자 이송, 서리달 열이틀]');
  assert.ok(!w.text.includes('정함'), 'nobody else reads it as told');
  assert.deepEqual(w.settled, ['낱장 — 생존자 이송, 서리달 열이틀']);
  const kept = withSettled(['낱장 — 날짜 미정', '열쇠 — 우물 밑'], w.settled);
  assert.deepEqual(kept, ['열쇠 — 우물 밑', '낱장 — 생존자 이송, 서리달 열이틀'], 'a later answer for the same thing replaces it');
});
test('성장 단계 follows the level on its own ladder; a creator\'s own value is left alone', () => {
  const s = (realm: string, level: number) => ({ gameId: 'g', x: 0, y: 0, hp: 1, roll: null, log: [], level, characterValues: { realm } });
  assert.equal(withRealm(s('견습 기사', 66)).characterValues?.realm, '상급 기사', '4차: Lv.66 was still 견습 기사');
  assert.equal(withRealm(s('1서클 마법사', 30)).characterValues?.realm, '3서클 마법사');
  assert.equal(withRealm(s('기사', 5)).characterValues?.realm, '견습 기사', 'the level decides, both ways');
  assert.equal(withRealm(s('떠돌이 검객', 90)).characterValues?.realm, '떠돌이 검객');
});
test('a companion behind the hero catches up faster, never past', () => {
  const s = { gameId: 'g', x: 0, y: 0, hp: 100, roll: null, log: [], level: 49, xp: 0, party: ['바레나'], companions: { 바레나: { level: 20, xp: 0 } } } as Session;
  const plain = gainXp(20, 0, 20000).level, caught = withXp(games[0], s, 20000, '퀘스트 완료').session.companions!.바레나.level;
  assert.ok(caught > plain, `4th test: 바레나 stayed ~20 behind (plain ${plain}, now ${caught})`);
  const far = withXp(games[0], { ...s, companions: { 바레나: { level: 48, xp: 0 } } }, 200000, 'x').session;
  assert.ok(far.companions!.바레나.level <= far.level!, 'never above the hero');
});
test('a bridged story line reaches old saves once, however often they load', () => {
  const old = JSON.stringify({ delivered: ['정령나무 뿌리 둘레에 거대 거미들의 알집이 뒤엉켜 있다'], log: ['시스템: 찾아낸 것 — 정령나무 뿌리 둘레에 거대 거미들의 알집이 뒤엉켜 있다', 'GM: 정령나무 뿌리 둘레에 거대 거미들의 알집이 뒤엉켜 있다. 당신은 물러섭니다.'] });
  const once = renamePlaces(old), twice = renamePlaces(once), s = JSON.parse(twice);
  assert.equal(once, twice, 'loading again changes nothing');
  assert.equal(s.delivered[0], '정령나무 뿌리 둘레에 거대 거미들의 알집이 뒤엉켜 있다. 알집 곁, 숲을 두른 결계 한 자락이 갈라져 있다');
  assert.ok(s.log[0].endsWith('결계 한 자락이 갈라져 있다') && s.log[1].startsWith('GM: 정령나무 뿌리 둘레에 거대 거미들의 알집이 뒤엉켜 있다. 당신은'), 'the step line follows, scene text is left as written');
  assert.ok(renamePlaces('"예선을 이긴 밤, 단원의 경기를 보러"').startsWith('"예선이 끝난 밤'));
  // No bridge matches the story as it is now: a save already moved to the new words never changes again.
  const lines = [...REGION_QUESTS.flatMap(r => r.steps), ...Object.values(MAIN_PROLOGUES).flatMap(p => [{ beats: p.firstBeats || [] }, ...(p.questChain || [])])].flatMap(st => st.beats || []).map(b => JSON.stringify(b.then));
  assert.deepEqual(lines.filter(l => renamePlaces(l) !== l), []);
});

test('the city shop opens grades with the level, prices by grade, and buying pays and wears', async () => {
  const { shopStock, shopTop, unlockLevel, buyFromShop, potionPrice } = await import('../app/_lib/shop');
  assert.deepEqual([1, 4, 20, 48, 82].map(shopTop), [1, 2, 3, 4, 5]);
  assert.equal(unlockLevel(3), 20);
  const at1 = shopStock('fantasy', 1, () => true, () => false);
  assert.ok(at1.every(r => r.row[2] === 1 && !r.locked || r.row[2] === 2 && r.locked === 4));
  const open = at1.filter(r => !r.locked), cheap = Math.min(...open.map(r => r.price)), dear = Math.max(...open.map(r => r.price));
  assert.ok(cheap >= 100 && dear <= 140 && cheap < dear);
  assert.ok(!shopStock('fantasy', 1, () => true, n => n === open[0].row[0]).some(r => r.row[0] === open[0].row[0]));
  const g = { ...games[0], wizardMain: '잿빛 문장의 기사' } as Game;
  const s = { log: [], inventory: [], equipped: {}, itemInfo: {}, characterGold: 200, level: 1, hp: 50 } as unknown as Session;
  const [name, kind, grade] = open[0].row;
  const after = buyFromShop(g, s, name, { grade, kind }, open[0].price)!;
  assert.equal(after.characterGold, 200 - open[0].price);
  assert.ok(after.inventory!.includes(name) && after.log.some(l => /구매 — \[고급\]/.test(l)));
  assert.equal(after.equipped?.[kind], name);
  assert.equal(buyFromShop(g, { ...s, characterGold: 10 }, name, { grade, kind }, open[0].price), undefined);
  assert.equal(potionPrice(1), 18);
});
test('the tags find an unmet person again by her look', () => {
  // The writer gets the real name with her look (heroCalls) and writes the look itself (2026-12-01); its tags still find her.
  const data: Record<string, unknown> = {};
  readWritten({ body: {} as never, state: { npcProfiles: [{ name: '미라벨 크로우', heroCalls: '견습 기록관' }], knownNpcs: ['미라벨 크로우'] } as never, data, prewritten: '【마탑 출장소 · 낮】 견습 기록관이 고개를 듭니다.\n---\n[등장: 견습 기록관]\n1. 견습 기록관에게 번호를 묻는다 [상대: 견습 기록관]\n2. 떠난다\n3. 기다린다', mode: '', partner: '' });
  assert.deepEqual(data.presentNpcs, ['미라벨 크로우']);
  assert.equal((data.goes as { talk: string }[])[0].talk, '미라벨 크로우');
  assert.equal((data.choices as string[])[0], '견습 기록관에게 번호를 묻는다', 'the player still reads her look');
});

// 5th test (2026-11-29): the escort's raiders waited at 그림우드, off the road to 사레타, so the goal could never close.
test('the escort is ambushed on the road it travels', () => {
  const map = games.flatMap(g => g.maps || []).find(m => m.pins.some(p => p.name === '레븐홀트') && m.pins.some(p => p.name === '사레타'))!;
  const at = (n: string) => map.pins.find(p => p.name === n)!;
  const raid = MAIN_PROLOGUES['잿빛 문장의 기사']?.questChain?.find(q => q.q.includes('세금 마차'))?.beats?.[0];
  assert.ok(raid && raid.do === 'defeat' && raid.at);
  const road = mapRoute(map, at('레븐홀트'), at('사레타').id).map(p => p.name);
  assert.ok(raid.at.some(w => road.includes(w)), `${raid.at} not on ${road.join(' → ')}`);
});

// Going to someone opens the talk with them; someone walking up to the hero still asks 대화하기/무시하기.
test('a talk the player went for is marked sought', () => {
  const t = turns.find(x => !x.session.mode && !x.session.threat)!;
  const go = replay({ ...t, message: '시스템이 이동을 확정했습니다. 플레이어가 한 행동: "북문 초소로 가서 에드리아 하르트에게 보고한다.". 도착한 장면을 쓰세요.', data: { ...t.data, talkTo: '에드리아 하르트' } });
  assert.deepEqual(go.session.talkPurpose, { npc: '에드리아 하르트', action: '북문 초소로 가서 에드리아 하르트에게 보고한다.', sought: true });
  const came = replay({ ...t, message: '주변을 살핀다', data: { ...t.data, talkTo: '에드리아 하르트' } });
  assert.equal(came.session.talkPurpose?.sought, undefined);
});

// The hero's register with a person: set once by the writer's [말투], loosened one step by the game as they grow close, never back.
// The register is the writer's [말투], kept until it writes another (user 2026-12-01): goodwill no longer loosens it.
test('the hero keeps one register per person until the writer changes it', () => {
  const s = (first: Register, now: Register, affection = 0, party: string[] = []) => ({ heroRegister: { 카시아: { first, now } }, relationships: [{ name: '카시아', affection }], party } as unknown as Session);
  assert.deepEqual(registerFor({} as Session, '카시아'), { soften: false });
  assert.deepEqual(registerFor(s('하십시오체', '하십시오체'), '카시아'), { now: '하십시오체', soften: false });
  assert.deepEqual(registerFor(s('하십시오체', '하십시오체', 90, ['카시아']), '카시아'), { now: '하십시오체', soften: false }, 'close or not, the game keeps it');
  const t0 = turns[0], g = gameOf(t0.gameId);
  const talk = { ...structuredClone(t0.session), mode: 'talk', talkNpc: '카시아', heroRegister: { 카시아: { first: '하십시오체', now: '하십시오체' } } } as Session;
  assert.equal(applyReply(g, talk, { line: '좋아.', choices: [], heroRegister: '해요체' }, '그래요').session.heroRegister?.카시아.now, '해요체', 'the writer changes it');
  assert.equal(applyReply(g, talk, { line: '좋아.', choices: [] }, '그래요').session.heroRegister?.카시아.now, '하십시오체', 'no tag: unchanged');
  const data: Record<string, unknown> = {};
  readWritten({ body: {} as never, state: {} as never, data, prewritten: '그 검이 눈에 들어오셨습니까?\n---\n[말투: 해요체]\n1. 네, 조사하러 왔어요.\n2. 먼저 보여 주세요.\n3. 아니요.', mode: 'talk', partner: '카시아' } as never);
  assert.equal(data.heroRegister, '해요체');
  assert.deepEqual(data.choices, ['네, 조사하러 왔어요.', '먼저 보여 주세요.', '아니요.']);
});
// Low in a fight, a carried potion is drunk by itself (user 2026-11-30): the fight plays itself, so a button came too late.
test('a potion is drunk in a fight when health runs low', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const s = { ...structuredClone(t0.session), level: 8, mode: 'combat' } as Session, max = maxHpOf(g, s);
  const fight = { ...foeCombat({ npc: '해골 병사', monster: true }, 3, 8), round: 1, lethal: true };
  const low = autoBattleStep(g, { ...s, hp: Math.max(2, Math.floor(max * 0.2)), inventory: ['회복 물약', '낡은 롱소드'], combat: fight });
  assert.ok(low.log.some(l => l.startsWith('전투: 회복 물약 사용 — ')) && !(low.inventory || []).includes('회복 물약'), 'no potion at 20% HP');
  const fine = autoBattleStep(g, { ...s, hp: max, inventory: ['회복 물약'], combat: fight });
  assert.deepEqual(fine.inventory, ['회복 물약'], 'drunk at full HP');
});

// 권민재 (2026-12-01): 장물 단속's search went another way (the hero sided with 카시아), was never marked, and the step's fight
// never reached the writer for 70 turns. A beat is marked with what really happened, and the step's fight is told regardless.
test('a beat that went another way is marked with what happened, and the fights after it are told', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = { ...gameOf(t0.gameId), wizardMain: '잿빛 문장의 기사' } as Game;
  const q = '견습 순찰로 진흙 골목의 장물 거래 단속하기', [search] = goalPath(g, q);
  const s0 = { ...structuredClone(t0.session), mode: undefined, talkNpc: undefined, threat: undefined, quests: [q], focus: q, delivered: [] as string[] } as Session;
  assert.ok(storyFights(g, s0).some(f => f.foe === '뒷골목 불량배'), 'the second beat\'s fight is told while the first is open');
  const r = applyReply(g, structuredClone(s0), { text: '【진흙 골목 · 낮】 카시아가 순순히 털어놓습니다.', choices: ['보고한다'], stepDone: [`${search} | 실제로는: 카시아가 협조해 나머지 무기를 도적에게 넘겼다고 털어놓았다`] }, '카시아에게 묻는다').session;
  assert.match(goalPath(g, q, r)[0], /^이미 일어남: 카시아가 협조해/, 'what really happened stands as the past');
});
test('the tags are read without the --- line, and a person of this world may attack', () => {
  assert.deepEqual(splitTail('본문입니다.\n[등장: 카시아]\n1. 간다'), ['본문입니다.', '[등장: 카시아]\n1. 간다']);
  assert.deepEqual(splitTail('본문입니다.\n———\n[등장: 카시아]'), ['본문입니다.', '[등장: 카시아]']);
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const s0 = { ...structuredClone(t0.session), mode: undefined, talkNpc: undefined, threat: undefined } as Session;
  const hit = applyReply(g, s0, { text: '【진흙 골목 · 밤】 카시아가 단검을 뽑아 듭니다.', choices: [], ambush: '카시아' }, '카시아를 몰아세운다').session;
  assert.deepEqual([hit.threat?.npc, hit.threat?.monster], ['카시아', false]);
});
// Who comes along is the writer's [함께] in a scene too (G10): for the job followed now, or for good with "| 계속".
test('someone the writer has come along joins from a scene, for the job or for good', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const s0 = { ...structuredClone(t0.session), mode: undefined, talkNpc: undefined, threat: undefined, party: [], tempParty: {} } as Session;
  const job = applyReply(g, structuredClone(s0), { text: '【진흙 골목 · 밤】 카시아가 따라나섭니다.', choices: ['간다'], comesAlong: [{ name: '카시아', stays: false }] }, '함께 가자고 한다').session;
  assert.deepEqual([job.party, !!job.tempParty?.['카시아']], [['카시아'], true]);
  const good = applyReply(g, structuredClone(s0), { text: '【진흙 골목 · 밤】 카시아가 손을 내밉니다.', choices: ['간다'], comesAlong: [{ name: '카시아', stays: true }] }, '함께 가자고 한다').session;
  assert.deepEqual([good.party, !!good.tempParty?.['카시아']], [['카시아'], false]);
  const made = applyReply(g, structuredClone(s0), { text: '【진흙 골목 · 밤】 낯선 이가 따라옵니다.', choices: ['간다'], comesAlong: [{ name: '지어낸 사람', stays: true }] }, '함께 가자고 한다').session;
  assert.deepEqual(made.party, [], 'only people of this world');
});
// After a fight the scene's own healing counts (a healer patches the hero); harm stays off, the fight's damage was counted once (G41).
test('after a fight a healer\'s care counts, the fight\'s damage is not taken twice', () => {
  const t0 = turns.find(x => x.name.includes('다이어울프'))!, g = gameOf(t0.gameId);
  const s0 = { ...structuredClone(t0.session), mode: undefined, talkNpc: undefined, threat: undefined, hp: 40 } as Session;
  const healed = applyReply(g, structuredClone(s0), { text: '【북문 초소 · 밤】 약초사가 상처를 싸맵니다.', choices: ['간다'], hpDelta: 20 }, '전투 결과: 3합의 공방 끝에 이겼습니다.').session;
  assert.ok(healed.hp >= 60, `healed to ${healed.hp}`);
  const echoed = applyReply(g, structuredClone(s0), { text: '【북문 초소 · 밤】 숨을 고릅니다.', choices: ['간다'], hpDelta: -30 }, '전투 결과: 3합의 공방 끝에 이겼습니다.').session;
  assert.ok(echoed.hp >= 40, `not hurt again: ${echoed.hp}`);
});

// 권민재, 2026-12-01 (v8xwxxcq6): both lines of 장물 단속 were marked, the writer never wrote [끝남], and the run circled for
// 50 turns; the next step never opened. The writer now states every open goal ([목표 상태]); the game only runs it (G46, G47).
test('a goal the writer says has ended closes and opens its next step; the game closes nothing by itself', () => {
  const s0: Session = JSON.parse(renamePlaces(readFileSync(path.join(root, 'tests', 'fixtures', 'stuck-mudlane.json'), 'utf8')));
  const g = gameOf(s0.gameId), q = '견습 순찰로 진흙 골목의 장물 거래 단속하기', next = '카시아가 빼돌린 물건의 행방 쫓기';
  const told = gmGoal(g, s0).goalStates.find(x => x.goal === q);
  // The fight is done; 에드리아's report is left (user 2026-12-03: the patrol closes at the giver's report).
  assert.deepEqual(told, { goal: q, states: ['계속', '끝남'], left: 1, opensNext: next }, 'the writer is told the report is left and what opens');
  const read = (tag: string) => { const data: Record<string, unknown> = {}; readWritten({ body: {} as never, state: {} as never, data, prewritten: `【진흙 골목 · 낮】 창고 앞에 섭니다.\n---\n${tag}\n1. 간다`, mode: '', partner: '' }); return data; };
  const scene = (data: Record<string, unknown>) => applyReply(g, structuredClone(s0), { text: '【진흙 골목 · 낮】 창고 앞에 섭니다.', choices: ['간다'], ...data }, '창고의 검을 모은다.').session;
  const kept = scene(read(`[목표 상태: ${q} | 계속]`));
  assert.deepEqual(kept.quests, [q], '계속: stays open');
  assert.deepEqual(scene(read('')).quests, [q], 'no word from the writer: the game does not close it');
  const ended = scene(read(`[목표 상태: ${q} | 끝남]`));
  assert.deepEqual(ended.quests, [next], '끝남: closed, and its next step opens');
  assert.ok(ended.log.some(l => l === `시스템: 새 목표 — ${next}`), ended.log.slice(-6).join(' / '));
  // The goal followed was closed and its next opened: the next is followed (user 2026-12-03: 카시아 opened, the current goal went blank).
  const closeWith = (focus: string | undefined) => applyReply(g, { ...structuredClone(s0), focus }, { text: '【진흙 골목 · 낮】 창고 앞에 섭니다.', choices: ['간다'], ...read(`[목표 상태: ${q} | 끝남]`) }, '창고의 검을 모은다.').session;
  assert.equal(currentGoalOf(closeWith(q)), next, 'the followed goal ended: its next is followed');
  assert.equal(currentGoalOf(closeWith(undefined)), '', 'a goal not followed ends: the game picks nothing');
  assert.deepEqual(scene(read(`[목표 상태: ${q} | 실패]`)).quests, [q], 'a story step has no 실패 (G61): it stays open');
  assert.deepEqual(scene(read(`[실패: ${q}]`)).quests, [q], 'nor by [실패]');
  const errand = { ...s0, quests: [q, '창고의 검 지키기'] };
  assert.deepEqual(gmGoal(g, errand).goalStates.map(x => x.states), [['계속', '끝남'], ['계속', '끝남', '실패']]);
  const failed = applyReply(g, structuredClone(errand), { text: '【진흙 골목 · 밤】 검을 잃었습니다.', choices: ['간다'], ...read('[목표 상태: 창고의 검 지키기 | 실패]') }, '지킨다.').session;
  assert.deepEqual(failed.quests, [q], "the writer's own errand can fail");
});

// G51: while a goal's next line meets someone elsewhere, they are there, even met before at home (2026-12-03 data check: 바레나,
// last seen at 7번 부두, never stood at 해신의 섬 for her line). Once the line is told, where they were last seen again.
test('someone a waiting line meets elsewhere stands there, though last seen at home', () => {
  const s0: Session = JSON.parse(renamePlaces(readFileSync(path.join(root, 'tests', 'fixtures', 'stuck-mudlane.json'), 'utf8')));
  const g = gameOf(s0.gameId), q = '봉인 신전의 바다뱀을 쓰러뜨리고 가문 인장석 되찾기', fight = '바다뱀이 쓰러지고';
  const s = { ...s0, quests: [q], focus: q, delivered: [...(s0.delivered || []), fight], npcSeen: { ...(s0.npcSeen || {}), 바레나: '7번 부두' } };
  assert.equal(npcWhereabouts(g, s).바레나, '해신의 섬');
  assert.equal(npcWhereabouts(g, { ...s, quests: [] }).바레나, '7번 부두', 'no line waiting: where she was last seen');
});

// The story's first goal is followed from the start (user 2026-12-03: 현재 목표 read 없음 for 1~4 turns in every new game).
test('a new game follows its first goal at once', () => {
  const g = gameOf(turns[0].gameId), s = makeSession(g);
  assert.ok(s.quests?.length === 1 && currentGoalOf(s) === s.quests[0], JSON.stringify({ quests: s.quests, focus: s.focus }));
});

// 2026-12-03 (thr3o2djt #2190): the scene reached 회색 탑's 해골 병사 while 카시아 was still open; the game told the writer it was a
// prepared line's fight but gave it no line to mark, the kill was lost and 에드리아's "clear the skeletons first" waited forever.
test('a next step fight fought early can be marked by the writer and counts when that goal opens', () => {
  const s0: Session = JSON.parse(renamePlaces(readFileSync(path.join(root, 'tests', 'fixtures', 'stuck-mudlane.json'), 'utf8')));
  const g = gameOf(s0.gameId), q = '카시아가 빼돌린 물건의 행방 쫓기', next = '회색 탑 폐허를 차지한 해골 병사 소탕하기';
  const before: Session = { ...s0, quests: [q], focus: q };
  const line = gmGoal(g, before).goalPaths?.[next]?.[0] || '';
  assert.ok(line.includes('해골 병사들이 무너져'), `the writer is given the fight's line: ${JSON.stringify(gmGoal(g, before).goalPaths)}`);
  const scene = (s: Session, data: Record<string, unknown>) => applyReply(g, structuredClone(s), { text: '【회색 탑 폐허 · 밤】 해골 병사가 무너집니다.', choices: ['간다'], ...data }, '전투 결과: 해골 병사를 쓰러뜨렸습니다.').session;
  const fought = scene(before, { stepDone: [line] });
  assert.deepEqual(fought.quests, [q], 'the fight opens nothing by itself');
  assert.ok(!storyFights(g, fought).some(f => f.foe === '해골 병사'), 'not offered again');
  assert.deepEqual(scene(before, {}).delivered, before.delivered, 'unmarked: nothing kept');
  const opened = scene(fought, { completedQuests: [q] });
  assert.deepEqual(opened.quests, [next]);
  assert.ok(gmGoal(g, opened).goalPath[0].startsWith('이미 일어남:'), gmGoal(g, opened).goalPath[0]);
});

// The main line's last step before the boss hands on to the finale goal when the writer closes it (G60, the same way as G47).
test('closing the last main step before the boss opens the finale goal', () => {
  const s0: Session = JSON.parse(renamePlaces(readFileSync(path.join(root, 'tests', 'fixtures', 'stuck-mudlane.json'), 'utf8')));
  const g = gameOf(s0.gameId), chain = mainChain(g.wizardMain) || [], last = chain[chain.length - 2].q, finale = finaleQuest(g)!;
  const before: Session = { ...s0, quests: [last], log: [...s0.log, ...chain.slice(0, -2).map(st => `시스템: 목표 완료 — ${st.q}`)] };
  assert.equal(gmGoal(g, before).goalStates[0].opensNext, finale, 'the writer is told the finale opens');
  const data: Record<string, unknown> = {};
  readWritten({ body: {} as never, state: {} as never, data, prewritten: `【사레타 · 밤】 함대가 모였습니다.\n---\n[목표 상태: ${last} | 끝남]\n1. 간다`, mode: '', partner: '' });
  const after = applyReply(g, structuredClone(before), { text: '【사레타 · 밤】 함대가 모였습니다.', choices: ['간다'], ...data }, '함대를 모은다.').session;
  assert.deepEqual(after.quests, [finale]);
});

// Number rules the game keeps (G54, G64, G66 and the pay after a fight), deleted with the judgments and put back.
test('number rules: like gap, giver goodwill, nothing paid twice after a fight', () => {
  const s0: Session = JSON.parse(renamePlaces(readFileSync(path.join(root, 'tests', 'fixtures', 'stuck-mudlane.json'), 'utf8')));
  const g = gameOf(s0.gameId), q = '견습 순찰로 진흙 골목의 장물 거래 단속하기';
  const aff = (s: Session, n: string) => (s.relationships || []).find(r => r.name === n)?.affection ?? 0;
  const liked = (s: Session) => applyReply(g, structuredClone(s), { text: '【진흙 골목 · 낮】 핍에게 빵을 나눠 줍니다.', choices: ['간다'], relationshipUpdates: [{ name: '핍', met: true, affectionChange: 5, because: '배고플 때 먹을 것을 줌' }] }, '빵을 나눠 준다.').session;
  const once = liked(s0), twice = liked(once);
  assert.ok(aff(once, '핍') > aff(s0, '핍'), 'the deed raises goodwill');
  assert.equal(aff(twice, '핍'), aff(once, '핍'), 'the same deed again within LIKE_GAP actions does not');
  const closed = applyReply(g, structuredClone({ ...s0, questGivers: { [q]: '에드리아 하르트' } }), { text: '【북문 초소 · 낮】 보고를 마칩니다.', choices: ['간다'], completedQuests: [q] }, '보고한다.').session;
  assert.equal(aff(closed, '에드리아 하르트') - aff(s0, '에드리아 하르트'), 10, 'the giver +10 on a finished job');
  const after = applyReply(g, structuredClone(s0), { text: '【진흙 골목 · 낮】 불량배가 쓰러집니다.', choices: ['간다'], goldDelta: 30, addItems: ['회복 물약'] }, '전투 결과: 3합의 공방 끝에 이겼습니다.').session;
  assert.equal(after.characterGold, s0.characterGold, 'no gold again after a fight');
  assert.equal((after.inventory || []).length, (s0.inventory || []).length, 'no item again after a fight');
});

// Read from the old game code (c675a56) and put back: a price taken for a paid line (G57), region stories by fame (G77),
// the cast cap per goal (G76), no harm in an arrival scene (G74).
test('a goal paid in the scene takes the story\'s amount, not the game\'s purse too', () => {
  const s0: Session = JSON.parse(renamePlaces(readFileSync(path.join(root, 'tests', 'fixtures', 'stuck-mudlane.json'), 'utf8')));
  const g = gameOf(s0.gameId), job = '가게 앞 쓸기';
  const at: Session = { ...s0, quests: [...(s0.quests || []), job], characterGold: 22, mode: 'talk', talkNpc: '말라키아' };
  const close = (goldDelta: number) => applyReply(g, structuredClone(at), { line: '약속한 2골드예요.', choices: [], completedQuests: [job], goldDelta }, '다 쓸었어요.').session;
  // Howard Lee 2026-12-05: 말라키아 handed the agreed 2, the writer wrote [골드: +2], and the game added its own 10 (+12).
  assert.equal(close(2).characterGold, 24, 'the amount handed over in the story, once');
  assert.ok(close(0).characterGold! > 22, 'no money in the scene: the game pays the goal');
});

test('a paid tip moves the writer\'s [골드] as given, region stories by fame, cast cap, arrival without harm', () => {
  const s0: Session = JSON.parse(renamePlaces(readFileSync(path.join(root, 'tests', 'fixtures', 'stuck-mudlane.json'), 'utf8')));
  const g = gameOf(s0.gameId), core = require('../app/_lib/game/core');
  const next = '카시아가 빼돌린 물건의 행방 쫓기', tip = core.goalPath(g, next)[0];
  const at = (gold: number): Session => ({ ...s0, quests: [next], focus: next, characterGold: gold, mode: 'talk', talkNpc: '핍' });
  const told = (s: Session, goldDelta: number) => applyReply(g, structuredClone(s), { line: '회색 탑 폐허로 간다더라.', choices: [], stepDone: [tip], goldDelta }, '50골드 드릴게요.').session;
  // 권민재 2026-12-03: 핍 asked 50, the writer wrote [골드: -50], and the game took the line's own 3 instead (G57).
  const paid = told(at(245), -50);
  assert.equal(paid.characterGold, 195, 'the writer\'s amount, not a price of the game\'s');
  assert.equal((paid.delivered || []).length, (s0.delivered || []).length + 1);
  assert.equal(told(at(20), -50).characterGold, 0, 'never below 0');
  const fame = (rep: number) => core.offerableJobs(g, { ...s0, reputation: rep }).map((j: { q: string }) => j.q);
  assert.ok(fame(0).length < fame(100000).length, 'higher-rank region stories open with fame');
  const goal = s0.quests![0];
  assert.equal(core.storyCastFull(g, { ...s0, focus: goal, storyNpcs: { goal, names: ['핍'] } }), false);
  assert.equal(core.storyCastFull(g, { ...s0, focus: goal, storyNpcs: { goal, names: ['핍', '카시아'] } }), true, '2 new people for a short goal');
  const arrived = applyReply(g, structuredClone(s0), { text: '【진흙 골목 · 낮】 골목에 닿습니다.', choices: ['간다'], hpDelta: -15 }, '시스템이 이동을 확정했습니다. 플레이어가 진흙 골목에 도착했습니다.').session;
  assert.equal(arrived.hp, s0.hp);
});

// 권민재 2026-12-03: 뒷골목 불량배 showed 29/29 at the start, then fought at 69 (gear added once the scene came back).
test('a fight shows from its start the HP it fights with', () => {
  const { startCombat } = require('../app/_lib/game/core'), { enemyStats } = require('../app/_lib/progression');
  const stats = enemyStats(5), known = { hp: stats.hp, dc: stats.dc, damage: stats.damage, power: 2 };
  const shown = startCombat({ npc: '뒷골목 불량배', monster: true, level: 5, power: 2, enemyHp: stats.hp, enemyMaxHp: stats.hp, enemyDc: stats.dc, enemyDamage: stats.damage, round: 0 }, known);
  const fought = startCombat(shown, known);
  assert.ok(shown.enemyMaxHp > stats.hp, 'gear is in the first number');
  assert.equal(fought.enemyMaxHp, shown.enemyMaxHp, 'the scene coming back does not change it');
  assert.equal(fought.enemyHp, shown.enemyHp);
});

// 0wxcoq1ef, 2026-12-03: the 장물 단속 창고 search was never marked (named nowhere, unlike a fight's line), and the talk that
// took the patrol opened it a second time as its own words "장물 거래 조사하기".
test('a search waiting here is named to the writer; a talk job in its own words is the giver\'s open goal', () => {
  const q = '견습 순찰로 진흙 골목의 장물 거래 단속하기';
  const here: Session = JSON.parse(renamePlaces(readFileSync(path.join(root, 'tests', 'fixtures', 'patrol-mudlane.json'), 'utf8')));
  const g = gameOf(here.gameId), line = goalPath(g, q, here)[0];
  assert.deepEqual(searchHere(g, here), [line], 'the 창고 line, worded as in goalPath');
  assert.equal(beatNamed(g, here, line)?.do, 'search', 'and read back as the search when the writer marks it');
  assert.deepEqual(searchHere(g, { ...here, delivered: [...(here.delivered || []), '진흙 골목 그림자 손 창고에서 밀수된 무기 더미가 나오고, 그 속에 잿빛 갈매기 문장이 새겨진 낡은 기사검이 섞여 있다. 창고를 지키던 카시아는 사레타에서 온 배에서 넘겨받았다고'] }), [], 'a save that told the longer line has it told');
  const t: { session: Session; data: Record<string, unknown>; message: string } = JSON.parse(renamePlaces(readFileSync(path.join(root, 'tests', 'fixtures', 'patrol-taken.json'), 'utf8')));
  assert.equal(t.data.task, '장물 거래 조사하기');
  const data = structuredClone(t.data), after = applyReply(g, structuredClone(t.session), data, t.message).session;
  assert.deepEqual(questsOf(after), [q], 'one patrol goal, not two');
  assert.equal(data.task, q, 'and the talk sets off on that goal (the page keeps data.task as the hidden task)');
  const other = applyReply(g, structuredClone(t.session), { ...structuredClone(t.data), task: '' }, t.message).session;
  assert.deepEqual(questsOf(other), [q]);
});


// The 봉인 의식 (user 2026-12-04): the 의식문 and the altar oath each take 20% off the final boss, kept in the story record, and
// the boss comes out at its place only once both are done.
test('the sealing ritual weakens the final boss and comes before it', () => {
  const g = { ...games[0], wizardMain: '잿빛 문장의 기사' } as Game, chain = mainChain(g)!, boss = finalBoss(g)!;
  const seals = chain.flatMap(st => st.beats).filter(b => b.do === 'search' && b.seal).map(b => b.then);
  assert.equal(seals.length, 2);
  const map = g.maps!.find(m => m.pins.some(p => p.name === bossPlace(g)))!, pin = map.pins.find(p => p.name === bossPlace(g))!;
  const at = { ...structuredClone(turns[0].session), mapId: map.id, pinId: pin.id, scenePlace: undefined, lastCheck: null, bossEdge: 0,
    log: chain.slice(0, -1).map(st => `시스템: 목표 완료 — ${st.q}`) } as Session;
  const with_ = (d: string[]) => ({ ...at, delivered: d });
  assert.equal(bossWaits(g, with_([seals[0]])), false, 'before the altar oath the boss is not there');
  assert.equal(bossWaits(g, with_(seals)), true);
  assert.equal(sealCut(g, with_([seals[0]])), 0.2);
  // The finale goal is named by the game, not by its step: the writer's mark for the altar line is still taken (Howard Lee test).
  const goal = { ...with_([seals[0]]), quests: [finaleQuest(g)!], focus: finaleQuest(g)! };
  assert.equal(beatNamed(g, goal, `해신의 섬에서 살펴보기 → ${seals[1]}`)?.then, seals[1]);
  assert.ok(goalPath(g, finaleQuest(g)!, goal)[0].includes(seals[1]), 'the writer is shown the altar line');
  assert.equal(Math.round(fightEdge(g, with_(seals), boss).openCut * 100), 40);
  assert.equal(Math.round(fightEdge(g, { ...with_(seals), bossEdge: 3 }, boss).openCut * 100), 60, 'with the boss rolls, at most 60%');
});

// At most 3 healing potions (user 2026-12-04): extra ones are left behind and the shop sells no more.
test('the bag holds at most three potions', async () => {
  const { capPotions, potionsIn, POTION_LIMIT } = await import('../app/_lib/game/core');
  const { buyFromShop } = await import('../app/_lib/shop');
  const bag = ['회복 물약', '낡은 검', '회복 물약', '회복 물약', '회복 물약', '회복 물약'];
  assert.deepEqual(capPotions(bag), ['회복 물약', '낡은 검', '회복 물약', '회복 물약']);
  assert.equal(potionsIn(capPotions(bag)), POTION_LIMIT);
  const g = games[0], s = { ...structuredClone(turns[0].session), mode: undefined, characterGold: 99999, inventory: ['회복 물약', '회복 물약', '회복 물약'] } as Session;
  assert.equal(buyFromShop(g, s, '회복 물약', { grade: 0, kind: 'item', desc: '' }, 10), undefined, 'a fourth potion was sold');
  assert.ok(buyFromShop(g, { ...s, inventory: ['회복 물약'] }, '회복 물약', { grade: 0, kind: 'item', desc: '' }, 10));
});

// A companion joins at the hero's level, or keeps a higher one (user 2026-12-04).
test("a companion joins at the hero's level, or keeps a higher one", () => {
  const s = { ...structuredClone(turns[0].session), level: 84, companions: { 바레나: { level: 20, xp: 5 }, 에드리아: { level: 90, xp: 0 } } } as Session;
  assert.deepEqual(joinedCompanions(s, '바레나').바레나, { level: 84, xp: 5 }, 'an old companion record is lifted to the hero');
  assert.equal(joinedCompanions(s, '에드리아').에드리아.level, 90, 'a higher one stays');
  assert.equal(joinedCompanions({ ...s, companions: {} }, '핍').핍.level, 84, "a new one starts at the hero's level");
});

// A companion fights like the ladder hero of its level (user 2026-12-04: 동료도 같은 기준으로); a Lv.84 ally added +384 at any level.
test('a companion at the hero level adds real 전투력, more for a higher level', async () => {
  const { ladderHero } = await import('../app/_lib/game/core');
  const g = games[0], hero = ladderHero(g, 84), alone = playerPower(g, hero);
  const withAlly = (level: number) => playerPower(g, { ...hero, party: ['동료'], companions: { 동료: { level, xp: 0 } } });
  assert.ok(withAlly(84) > alone * 1.3, `Lv.84 ally: ${alone} -> ${withAlly(84)}`);
  assert.ok(withAlly(84) > withAlly(40), 'a higher companion counts more');
});
