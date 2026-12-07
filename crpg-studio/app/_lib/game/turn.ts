// One turn's GM reply applied to the session: HP, items, people, goals, rewards, the log, and whatever the scene sets
// on the player next (a monster, a hostile NPC). Pure: no React, no network. The play screen applies the result and
// shows the effects; tests replay recorded replies through it (tests/turn.test.ts).
import { bossOpen, joinedCompanions, potionsIn, capPotions, POTION_LIMIT, AFTER_MAIN_XP, stepOf, goalPeople, asYou, registerFor, REGISTERS, type Register, withSettled, beatNamed, nextOpened, questsDone, goalStatesOf, LIKE_GAP, QUEST_AFFECTION, storyNpcsAfter, placeHeading,  talkStartIndex, metNames, NPC_LOOKS, relationOf, heroFits, wasTold, wearNew, rollOutcome, timeOfDay,  gritOf, goalPath, preparedGoal, currentGoalOf, alikeQuest, sameQuest, PARTY_LIMIT, npcLevel, joinTemp, FIRST_LIKE_MAX, dismissTemps, storyFoes, foeLevel, withStory, storyProgress, storyPointsOf, finalBoss, weightOf, questStakes, questWeight, MapPin, cityPlaces, cityOfPlace, defaultMapGenre, defaultCharacterConfig, Game, DiceResult, Session, TALK_LIMIT, talkTurns, questsOf, QUEST_REPUTATION, startGold, applyQuests, clampAffection, attitudeTier, REPUTATION_STEP, clampReputation, reputationRank, formatReputation, knownNpcNames, makeId, AFTERMATH, reachablePins, d, startCombat, debugFoe, HOSTILE_AFFECTION, CLASH_GAP, maxManaOf, maxHpOf, growthFields, growStats, withXp, storyEnds, TALK_ACCEPT, rewardBase, regionWhere, playerActs, HP_REGEN_TURN, QuestClear, battleIntro, josa, talkEntries, withPlayerLine, QUEST_GOLD, AFFECTION_STEP, AFFECTION_UNIT, AFFECTION_GAIN, MANA_REGEN_TURN, train } from './core';
import type { Beat } from '../quest-beats';
import { GRADE_LABELS, KIND_LABELS, SKILLS, infoOf, gearOf, bonusText, skillText, enemyGear, gradeForTier, dropChance, rollGrade, rollSkill, randomGearKind, gearName, POTIONS, healShareOf, enemySkill, enemySkillText, type EnemySkill, type Grade, type ItemInfo, type ItemKind, type Equipped } from '../items';
import { foesOf, findFoe, trophyOf, foeImage, isFoeName, pickEncounter, foeInText, wordIn, type Foe } from '../monsters';
import { POWER_TIERS, MAX_POWER, MAX_LEVEL, foeLevelRange, enemyStats, levelBonus, gainXp, xpToNext, storyLevel, storyLevelAt, xpToReach, battleXp, questXp, deedXp, levelForTier, tierOfLevel, encounterLevel } from '../progression';


// What the screen shows besides the new session; it adds the timestamps (keys) itself.
export type TurnEffects = { notice?: string; repBurst?: { delta: number; total: number }; questClear?: Omit<QuestClear, 'key'>; levelBurst?: number };
// session: the new state (with a threat when a fight or a hostile NPC comes next). settled: the same turn without that
// threat, for the story summary and the director. major: the director should read this turn now.
export type TurnResult = TurnEffects & { session: Session; settled: Session; major: boolean };
// settle: no reply to apply, only what the game itself has already decided (a won fight's goals, page.tsx finishBattle): the
// goals it finished close and pay now, with the clear window, before the scene after the fight is written.
export type TurnContext = { event?: { id: string; text: string; trigger: string }; diceResult?: DiceResult; debug?: boolean; settle?: boolean };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyReply(game: Game, current: Session, data: any, message: string, { event, diceResult, debug = false, settle = false }: TurnContext = {}): TurnResult {
  const fx: TurnEffects = {};
  // What the player reads (scene, lines, choices) says 당신, never 주인공 (asYou).
  for (const k of ['text', 'line', 'gesture', 'playerLine']) if (typeof data[k] === 'string') data[k] = asYou(data[k]);
  if (Array.isArray(data.choices)) data.choices = data.choices.map(asYou);
  if (Array.isArray(data.parts)) data.parts = data.parts.map((p: unknown) => p && typeof p === 'object' ? { ...p, text: asYou((p as { text?: unknown }).text) } : p);
  // The heading's time is the game clock's (timeOfDay), whatever the writer put there.
  if (typeof data.text === 'string' && !debug) data.text = placeHeading(game, current, data.text).replace(/^(\s*【[^】·]+·\s*)[^】]*】/, `$1${timeOfDay(current)}】`);
  // The scene that wraps up a fight, a flight or a talk (its prompt carries that fight's numbers).
  const aftermath = AFTERMATH.test(message);
  // The numbers are the game's (2026-11-19 playtest). The bookkeeper reads the log, so it took a fight's "받은 피해 68" off a
  // second time (a won fight ended in death), echoed the last fight's -11 inside a talk, and took back a roll's +40 gold and
  // +30 fame on the next turn. It may still report harm or care the scene itself did (a trap, a healer), within limits, and
  // gold the player handed over or took in a deal that named the amount; gear is paid by the game alone. Fame is the writer's [명성] (2026-12-01: zeroed here, every [명성] was lost).
  if (!debug) {
    const max = maxHpOf(game, current), hpSaid = Number(data.hpDelta) || 0;
    data.hpDelta = current.mode === 'combat' ? data.hpDelta : current.mode === 'talk' || settle || message.startsWith('시스템이 이동을 확정') ? 0
      : aftermath ? Math.max(0, Math.min(Math.round(max * 0.3), Math.trunc(hpSaid)))
      : Math.max(Math.min(-1, -Math.round(max * 0.2)), Math.min(Math.round(max * 0.3), Math.trunc(hpSaid)));
    // Scene harm stops at 1: only a fight kills.
    if (data.hpDelta < 0 && current.mode !== 'combat') data.hpDelta = Math.max(data.hpDelta, 1 - current.hp);
    // Gold moves as the writer said ([골드]). After a fight the game has settled the drop or the loss itself and tells the writer
    // so ("게임이 이미 줌/뺐음", page.tsx finishBattle); what else changed hands in that scene is the writer's.
    // ...but the scene right after a fight pays nothing more: the game already gave the drop (a win paid twice, audit 2026-11-23).
    data.goldDelta = message.startsWith('전투 결과:') ? 0 : Math.round(Number(data.goldDelta) || 0);
    if (message.startsWith('전투 결과:')) data.addItems = [];
    // Gear comes from fights and finished goals (the game's tables); other gear the scene hands over is kept as a story thing,
    // never worn (the scenes kept mentioning a sword the bag didn't have, 2026-11-20). What was obtained is the bookkeeper's
    // reading; the player's words no longer have to say "챙긴다" (user 2026-11-26). A goal's reward it names is graded below.
  }
  // A roll's numbers are the game's, by its weight; what the writer and the bookkeeper wrote is the story, not the payout.
  // A small attempt that simply worked (no die thrown, page.tsx) pays nothing of its own.
  // What it costs or pays follows the situation the roll was about (rollOutcome): body, money, a person, a thing, a name.
  const rollPay = diceResult && diceResult.die > 0 ? rollOutcome(game, current, { weight: diceResult.weight, dc: diceResult.dc, success: diceResult.onSuccess, failure: diceResult.onFailure, person: diceResult.person }, diceResult.success, diceResult.critical) : undefined;
  // The roll's own cost (the hurt of a failure) is the game's and the writer is told so; what else the scene moved is the writer's tags.
  if (diceResult && rollPay && !diceResult.success) data.hpDelta = (Number(data.hpDelta) || 0) - rollPay.hp;
    const delta = Number(data.hpDelta);
    let hp = Number.isFinite(delta) ? Math.max(0, Math.min(maxHpOf(game, current), current.hp + Math.max(-maxHpOf(game, current), Math.min(maxHpOf(game, current), Math.trunc(delta))))) : current.hp;
    const inventory = [...(current.inventory || [])];
    const gotItems = (Array.isArray(data.addItems) ? data.addItems : []).map((v: unknown) => typeof v === 'string' ? { name: v.trim() } : v && typeof v === 'object' && typeof (v as { name?: unknown }).name === 'string' ? v as { name: string; kind?: unknown; desc?: unknown; skill?: unknown } : null).filter((v: { name: string } | null): v is { name: string; kind?: unknown; desc?: unknown; skill?: unknown } => !!v && !!v.name.trim()).slice(0, 5);
    // Gear the player already owns isn't handed out again (potions and other items can stack).
    const add: string[] = gotItems.map((v: { name: string }) => v.name.trim()).filter((n: string, i: number, a: string[]) => !(infoOf(n, current.itemInfo).kind !== 'item' && ((current.inventory || []).includes(n) || a.indexOf(n) !== i)));
    const remove = Array.isArray(data.removeItems) ? data.removeItems.filter((v: unknown): v is string => typeof v === 'string').slice(0, 5) : [];
    // A healing potion the scene used up (resting and drinking one) heals the way using it from the bag does; when the GM
    // also raised hpDelta for the same drink, the larger of the two counts, not both.
    let potionHeal = 0; const drunk: string[] = [];
    // A healing item heals when the bookkeeper read it used (it raised hpDelta); one handed to someone just leaves the bag.
    const used = Number(data.hpDelta) > 0;
    for (const item of remove) { const idx = inventory.indexOf(item); if (idx < 0) continue; inventory.splice(idx, 1); const share = healShareOf(item, infoOf(item, current.itemInfo)); if (share > 0 && used) { potionHeal += Math.round(maxHpOf(game, current) * share); drunk.push(item); } }
    if (potionHeal > 0) hp = Math.max(hp, Math.min(maxHpOf(game, current), current.hp + potionHeal));
    // Natural recovery on a calm turn: no fight, no threat, and the scene didn't hurt the player.
    const hpBeforeRest = hp;
    if (!settle && current.mode !== 'combat' && !current.threat && hp > 0 && hp >= current.hp && hp < maxHpOf(game, current)) hp = Math.min(maxHpOf(game, current), hp + Math.max(1, Math.round(maxHpOf(game, current) * HP_REGEN_TURN)));
    // The recovery is a number line (G30): the game no longer makes up how it happened (a bowl of soup in town, by the place name).
    const restNote = hp > hpBeforeRest ? `시스템: 숨을 돌려 회복 · HP ${hpBeforeRest} → ${hp}` : '';
    // The drink line shows what the potion did; the rest note after it shows the calm turn's own recovery.
    const drinkNote = !drunk.length ? '' : hpBeforeRest > current.hp ? `시스템: 사용 — ${drunk.join(', ')} · HP ${current.hp} → ${hpBeforeRest}` : `시스템: 사용 — ${drunk.join(', ')}`;
    for (const item of add) if (item.length <= 80) inventory.push(item);
    const flags = [...(current.flags || [])];
    for (const flag of (Array.isArray(data.addFlags) ? data.addFlags : [])) {
      if (typeof flag !== 'string' || flag.length > 80 || !flag.trim()) continue;
      const separator=flag.indexOf(':');
      const category=separator>0?flag.slice(0,separator).trim():'';
      // Mutable current values replace the previous value; historical events remain append-only.
      if (['막','소속','경지','재물','현재위치','현재목표'].includes(category)) {
        for (let i=flags.length-1;i>=0;i--) if (flags[i].startsWith(category+':')) flags.splice(i,1);
      }
      if (!flags.includes(flag)) flags.push(flag);
    }
    const activeImageKey = typeof data.imageKey === 'string' && ((game.npcPortraits||[]).some(n=>!!n.image&&`${n.name}::기본`===data.imageKey)||(game.imageCells||[]).some(cell=>{const row=(game.imageRows||[]).find(r=>r.id===cell.rowId);const col=(game.imageColumns||[]).find(c=>c.id===cell.columnId);return row&&col&&`${row.name}::${col.name}`===data.imageKey;})) ? data.imageKey : undefined;
    const suggestedActions = Array.isArray(data.choices) ? data.choices.filter((v: unknown): v is string => typeof v === 'string' && v.trim().length > 0).map((v: string) => v.trim().slice(0, 140)).slice(0, 4) : [];
    const relationships = [...(current.relationships || [])], likedAt = { ...(current.likedAt || {}) };
    if (Array.isArray(data.relationshipUpdates)) {
      for (const raw of data.relationshipUpdates.slice(0, 12)) {
        if (!raw || typeof raw.name !== 'string' || isFoeName(defaultMapGenre(game), raw.name)) continue;
        const name = raw.name.trim().slice(0, 50);
        if (!name || name === (game.characterConfig || defaultCharacterConfig()).initialName) continue;
        const index = relationships.findIndex(p => p.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase());
        if (index < 0 && raw.met !== true) continue;
        // Only this world's people join the relations; a name made up in a scene does not (user 2026-11-27: no nameless people).
        if (index < 0 && !debug && !knownNpcNames(game, current).includes(name)) continue;
        const previous = index >= 0 ? relationships[index] : undefined;
        const relation = typeof raw.relation === 'string' && raw.relation.trim() ? raw.relation.trim().slice(0, 30) : previous ? (!previous.relation || previous.relation === '초면' ? '지인' : previous.relation) : '초면'; // met before: no longer 초면 (브리아 stayed 초면 after many dealings)
        // A first meeting sets a first impression; after that the GM only says how much this scene moved it, and the game
        // adds it up. When the GM wrote the whole value, it echoed a stale one: a finished quest's +5 came back as -5.
        // One scene moves affection by at most AFFECTION_STEP, so a single line can't flip a friend into an enemy; test commands are exempt.
        const proposed = typeof raw.affection === 'number' && Number.isFinite(raw.affection) ? clampAffection(raw.affection) : undefined;
        const change0 = typeof raw.affectionChange === 'number' && Number.isFinite(raw.affectionChange) ? raw.affectionChange : 0;
        // Whether a deed moves them again is the writer's: the log line names why goodwill last rose (affectionNotes).
        // A gain counts AFFECTION_GAIN times the writer's amount (user 2026-12-01: +5 a deed was too slow); a loss as written.
        // The same liked deed raises goodwill once per LIKE_GAP actions (a number): doing it every scene does not farm it.
        const likeKey = change0 > 0 && typeof raw.because === 'string' && raw.because ? `${name}|${raw.because}` : '';
        const again = !!likeKey && playerActs(current) - (likedAt[likeKey] ?? -LIKE_GAP) < LIKE_GAP;
        if (likeKey && !again) likedAt[likeKey] = playerActs(current);
        const change = again ? 0 : change0 > 0 ? change0 * AFFECTION_GAIN : change0;
        // How much is the writer's [호감] amount (user 2026-12-01), at most AFFECTION_STEP a scene.
        const step = Math.max(-AFFECTION_STEP, Math.min(AFFECTION_STEP, Math.round(change))), affection = debug && proposed !== undefined ? proposed : clampAffection((previous?.affection ?? 0) + step);
        const person = { id: previous?.id || makeId(), name: previous?.name || name, relation, affection };
        if (index >= 0) relationships[index] = person;
        else if (relationships.length < 100) relationships.push(person);
      }
    }
    const offeredBy = (x: unknown) => x && typeof x === 'object' ? String((x as { giver?: unknown }).giver || '').trim() || (current.mode === 'talk' ? current.talkNpc || '' : '') : '';
    // Offers land on prepared stories only; one that matches none (or the giver's story already running) adds no goal.
    const offerText = (x: unknown) => typeof x === 'string' ? x : x && typeof x === 'object' ? String((x as { text?: unknown }).text || '') : '';
    // This turn's own lines (the player's words, the scene or the talk reply), the same ones the log gets below.
    // A thing the partner noticed is told once per talk: the writer names it on every reply that leans on it (에드리아's
    // [소지품: 인장 반지] twice in one talk, 2026-11-20).
    // A step is done when the writer says it wrote it out ([단계 완료]), and only then (user 2026-11-27). The writer already told
    // what it brought, so the game keeps it in delivered, not in a line of its own (that told it twice).
    // A beat that went another way comes with what happened instead ("줄 | 실제로는: …"): goalPath shows that as what happened.
    const stepsTold: string[] = debug ? [] : Array.isArray(data.stepDone) ? data.stepDone.map(String) : data.stepDone === true ? [''] : [];
    const judged: Beat[] = [], beatNotes = { ...(current.beatNotes || {}) };
    for (const said of stepsTold) {
      const [t, note = ''] = said.split(/\s*\|\s*실제로는\s*[:：]?\s*/);
      const b = beatNamed(game, { ...current, delivered: [...(current.delivered || []), ...judged.map(x => x.then)] }, t);
      if (b && !judged.includes(b)) { judged.push(b); if (note.trim()) beatNotes[b.then] = note.trim().slice(0, 200); }
    }
    // A thing the partner noticed is told once per talk (G69, c675a56 turn.ts:136).
    const noticed = current.mode === 'talk' && typeof data.howKnown === 'string' ? data.howKnown.match(/^\[소지품: [^\]]+\]/)?.[0] : undefined;
    if (noticed && current.log.slice(Math.max(0, talkStartIndex(current.log, current.talkNpc || ''))).some(l => l.startsWith(`대화-단서: ${noticed}`))) data.howKnown = '';
    const turnLog = settle ? current.log : [...withPlayerLine(current.log, current.mode === 'talk' ? data.playerLine : ''), ...(current.mode === 'talk' && current.talkNpc && !data.talkLeft ? [...talkEntries(current.talkNpc, data)] : [`GM: ${String(data.text || 'GM 응답이 없습니다.')}`])];
    // The opening reply (the player hasn't said anything yet) never ends a talk.
    const talking = current.mode === 'talk' && !!current.talkNpc ? talkTurns({ ...current, log: turnLog }) : 0;
    const talkOver = data.endTalk === true;
    // Goals are judged on what this turn did, a talk ending now counting as ended: judged on the turn before, a goal
    // whose last step was the report to 에드리아 closed only after the hero had set off for the next place.
    const delivered = judged.length ? [...(current.delivered || []), ...judged.map(b => b.then).filter(t => !wasTold(current.delivered, t))] : current.delivered;
    const seen = { ...current, delivered, log: [...turnLog, ...(talkOver ? [`시스템: ${current.talkNpc}${josa(current.talkNpc!, '와')}의 대화가 끝났습니다.`] : [])] };
    // A 실패 for a story step is no trigger: its states (told to the writer) have none (G61).
    data.failedQuests = (Array.isArray(data.failedQuests) ? data.failedQuests : []).filter((c: unknown) => !questsOf(current).some(q => !goalStatesOf(game, q).includes('실패') && applyQuests([q], { failedQuests: [c] }).failed.length));
    const closing = applyQuests(questsOf(current), { completedQuests: data.completedQuests, failedQuests: data.failedQuests }).done;
    // A job the hero took in a talk is the writer's [대화 끝: … | 맡은 일], the one say on it (the bookkeeper's own list there was a second):
    // 레지나's 창고와 부엌 정리 was taken, the bookkeeper's addQuests came back empty, and her story never started (2026-11-23).
    // A job named in words no prepared step has, taken from someone whose own story goal is open, is that goal (user 2026-12-03:
    // 에드리아's 장물 단속, opened as the exam closed, opened again as the talk's "장물 거래 조사하기").
    const theirs = current.mode === 'talk' && current.talkNpc ? questsOf(current).find(q => !closing.includes(q) && stepOf(game, q) && (goalPeople(game, q).includes(current.talkNpc!) || current.questGivers?.[q] === current.talkNpc)) : undefined;
    const ownJob = (t: string) => { const st = stepOf(game, preparedGoal(game, current, t, closing)); return theirs && (!st || st === stepOf(game, theirs)) ? theirs : t; };
    // (the page keeps data.task as the hidden task the talk set off on, so it gets the goal's name too)
    if (current.mode === 'talk' && typeof data.task === 'string' && data.task) data.task = ownJob(data.task);
    const taken = current.mode === 'talk' && current.talkNpc && typeof data.task === 'string' && data.task ? [{ text: data.task, giver: current.talkNpc }] : [];
    // What a goal the writer closed hands on to opens with it (G47, G60): the writer was told so with the goal (goalStates).
    const handedOn = closing.map(q => nextOpened(game, q)).filter(n => n && ![...questsOf(current), ...questsDone(current)].some(x => sameQuest(x, n))).map(text => ({ text, giver: '' }));
    const addQuests = [...(Array.isArray(data.addQuests) ? data.addQuests : []), ...taken, ...handedOn].flatMap((x: unknown) => { const giver = offeredBy(x), q = preparedGoal(game, current, offerText(x), closing); return q ? [{ text: q, giver }] : []; }).filter((o, i, all) => all.findIndex(p => p.text === o.text) === i);
    const questLog0 = applyQuests(questsOf(current), { ...data, addQuests }, current.questGivers || {});
    // The hidden task (a talk's settled job) ends quietly when the GM closes it: no goal line, no purse.
    const taskText = current.task?.text || '', taskEnds = !!taskText && [data.completedQuests, data.failedQuests].flat().some((c: unknown) => typeof c === 'string' && (c.trim() === taskText || alikeQuest(taskText, c.trim())));
    // A quest with no recorded giver (the story's opening main quest) that closes in a talk counts the talk partner as its giver.
    // Who gave a goal is what the writer said when it was taken ([맡음 … | 맡긴 사람]); the talk partner no longer stands in (G24).
    const questLog = questLog0;
    // The writer's [끝남] decides a goal is done; the game pays it by its weight (user 2026-12-01: like the main quest).
    // With the main line done (the way to the final boss open), a goal pays AFTER_MAIN_XP times the experience (user 2026-12-03:
    // the line leaves the hero near Lv.80, the boss is an even fight at 100; a normal side goal is then 3 levels, not half of one).
    const afterMain = bossOpen(game, current) ? AFTER_MAIN_XP : 1;
    const questPays = questLog.done.map(q => { const p = questStakes(questWeight(game, q), current.level || 1); return { ...p, xp: p.xp * afterMain }; });
    const questSum = (k: 'xp' | 'gold' | 'rep') => questPays.reduce((a, p) => a + p[k], 0);
    const exercised = Array.isArray(data.trained) ? data.trained.filter((id: unknown): id is string => typeof id === 'string' && growthFields(game).some(f => f.id === id)).slice(0, 2) : [];
    // A roll with someone's trust on it costs goodwill by the dice (a number), added to whatever the writer's [호감] moved for
    // them this turn (G27): it used to replace the writer's change.
    const pay = (name: string, by: number) => { const i = relationships.findIndex(p => p.name.trim() === name.trim()); if (i >= 0) relationships[i] = { ...relationships[i], affection: clampAffection(relationships[i].affection + by) }; };
    // A talk's [명성] is the writer's (it is told a deed told again was paid when done); the talk writer has no [성장].
    if (current.mode === 'talk') data.xpGain = undefined;
    const repDelta = (typeof data.reputationDelta === 'number' && Number.isFinite(data.reputationDelta) ? Math.max(-REPUTATION_STEP, Math.min(REPUTATION_STEP, Math.round(data.reputationDelta))) : 0) + questSum('rep');
    // Every affection change is spelled out, so the player sees what their choices did.
    // A first meeting's impression too: the relationship tab showed goodwill the log never mentioned (2026-11-19 playtest).
    if (rollPay?.person) pay(rollPay.person.name, rollPay.person.by);
    for (const giver of questLog.doneGivers) if (giver) pay(giver, QUEST_AFFECTION);
    const affectionNotes = relationships.flatMap(p => { const before = (current.relationships || []).find(r => r.id === p.id); const diff = before ? p.affection - before.affection : p.affection; return diff ? [`${p.name} ${before ? '호감도' : '첫인상'} ${diff > 0 ? '+' : ''}${diff} (${attitudeTier(p.affection).label})`] : []; });
    if (affectionNotes.length) fx.notice = affectionNotes.join(' · ');
    const reputation = clampReputation((current.reputation || 0) + repDelta);
    // The writer's [골드] is what the scene moved (a trade, a bribe, a fee handed over). A goal closed in a turn where money came in
    // was paid by that, the amount agreed in the story; the game's purse only when none did (user 2026-12-07: 말라키아 handed the
    // agreed 2 and the game added its 10). shortcut: two goals closed in one turn, one paid in the scene, leaves the other unpaid. Never below 0.
    const goldBefore = current.characterGold ?? startGold(game);
    const sceneGold = typeof data.goldDelta === 'number' && Number.isFinite(data.goldDelta) ? Math.round(data.goldDelta) : 0;
    const goldDelta = Math.max(-goldBefore, sceneGold + (sceneGold > 0 ? 0 : questSum('gold')));
    const characterGold = goldBefore + goldDelta;
    // Why, for the record: the writer's 까닭 for the scene's money, 목표 보수 for the game's pay (Howard Lee 2026-12-05: 골드 -1000 with no reason).
    const goldWhy = [sceneGold && typeof data.goldWhy === 'string' ? data.goldWhy.trim() : '', sceneGold <= 0 && questSum('gold') ? '목표 보수' : ''].filter(Boolean).join(', ');
    // A big deed gets its own fanfare instead of a quiet log line.
    if (Math.abs(repDelta) >= 300 && !questLog.done.length) fx.repBurst = { delta: repDelta, total: reputation };
    // A companion leaves when the writer says so ([떠남], user 2026-12-01); the game used to send them off on its own (goodwill
    // below 0, or three actions after their job), and 바레나 left on the boat mid-salvage, 넬 at a talk's first line (6th playtest).
    const deserters = (current.party || []).filter(n => Array.isArray(data.leaves) && data.leaves.some((x: unknown) => typeof x === 'string' && x.trim() === n.trim()));
    const party = (current.party || []).filter(n => !deserters.includes(n));
    // The game ends only when its final boss falls (finishBattle sets bossDown), whichever way the player came.
    const goalCompleted = current.goalCompleted === true || current.bossDown === true;
    // Named people come from the game's cast (portraits, prompt NPC list, people already met) or were just met in this scene (relationships above).
    const knownNpcs = knownNpcNames(game, current);
    // Who is on stage is the writer's [등장] (presentNpcs, user 2026-11-27), for people the game knows.
    const sceneText = String(data.text || ''), onStage = current.sceneNpcs || [];
    const sceneNpcs = Array.isArray(data.presentNpcs) ? [...new Set(data.presentNpcs.filter((v: unknown): v is string => typeof v === 'string').map((v: string) => v.trim()).filter((v: string) => !!v && (debug || ((!knownNpcs.length || knownNpcs.includes(v) || relationships.some(r => r.name === v))))))].slice(0, 3) as string[] : onStage;
    // A talk or fight keeps its partner on stage; the encounter prompt only returns for newcomers.
    // Companions travel with the player, so the GM naming one in the scene never turns into a fresh encounter.
    // Who was dealt with is cleared by the game's own moves (moveTo, walkInTown), never by a heading.
    const handledBefore = current.handledNpcs || [];
    const talkTo = !current.mode && typeof data.talkTo === 'string' ? data.talkTo : '';
    // A talk keeps its partner on stage to its last line; they step off when the talk window closes (page endTalk, user 2026-12-03).
    const stageNpcs = current.mode ? onStage : talkTo ? [...new Set([talkTo, ...sceneNpcs])].slice(0, 3) : [...new Set([...sceneNpcs.filter(n => !(current.party || []).includes(n) && !isFoeName(defaultMapGenre(game), n))])].slice(0, 3);
    // A test action may also teleport within the current map.
    const debugPin = debug && typeof data.moveToPinId === 'string' ? (game.maps || []).find(m => m.id === current.mapId)?.pins.find(p => p.id === data.moveToPinId && p.id !== current.pinId && p.kind !== 'event' && p.kind !== 'exit') : undefined;
    const handledNpcs = talkTo ? handledBefore.filter(n => n !== talkTo) : handledBefore;
    // What the player set out to do (a move carries it in quotes) and whether it was going to this person: then the talk opens
    // on its own once the scene is read, with no 대화하기/무시하기 (5th test: asked again 10 times after "report to 에드리아").
    const doing = message.match(/(?:한 행동|하려던 일): "([^"]+)"/)?.[1] || (/^(시스템|전투 결과)/.test(message) ? '' : message);
    // The hero's register with the talk partner: the writer's [말투], whenever it writes one (user 2026-12-01).
    const partnerNow = current.mode === 'talk' ? current.talkNpc || '' : '', had = partnerNow ? current.heroRegister?.[partnerNow] : undefined;
    const spoken = partnerNow && (REGISTERS as readonly string[]).includes(data.heroRegister) ? had ? { ...had, now: data.heroRegister as Register } : { first: data.heroRegister as Register, now: data.heroRegister as Register } : undefined;
    const sought = !!talkTo && !!doing && (current.choiceTalk?.[doing] === talkTo || doing.includes(talkTo));
    // Whatever an NPC's strength turns out to be the first time, it stays that way for every later fight.
    const knownFoe = current.combat ? current.npcCombat?.[current.combat.npc] : undefined;
    const combat = current.mode === 'combat' && current.combat ? (current.combat.round === 0 ? startCombat(current.combat, knownFoe || data.enemy, game) : { ...current.combat, itemUse: undefined }) : current.combat;
    const npcCombat = current.mode === 'combat' && current.combat?.round === 0 && combat && !knownFoe ? { ...(current.npcCombat || {}), [combat.npc]: { hp: combat.enemyMaxHp, dc: combat.enemyDc, damage: combat.enemyDamage, power: combat.power } } : current.npcCombat;
    // No stand-in choices: a scene that ends without any gets them drawn by the play screen (drawChoicesIfStuck).
    const nextActions = settle ? current.suggestedActions || [] : current.mode === 'combat' ? [] : current.mode === 'talk' ? suggestedActions.slice(0, 3) : suggestedActions;
    // A voice is fixed the first time an NPC speaks and never rewritten afterwards.
    const npcVoices = { ...(current.npcVoices || {}) };
    for (const v of Array.isArray(data.npcVoices) ? data.npcVoices : []) if (v && typeof v.name === 'string' && typeof v.style === 'string' && !npcVoices[v.name]) npcVoices[v.name] = v.style;
    const manaMax = maxManaOf(game, current);
    const choiceDest = data.goes && typeof data.goes === 'object' ? data.goes as Record<string, string> : undefined;
    const choiceTalk = data.talks && typeof data.talks === 'object' ? data.talks as Record<string, string> : undefined;
    const choiceFight = data.fights && typeof data.fights === 'object' ? data.fights as Record<string, string> : undefined;
    // A moment the story turns on (a step done, a job taken, ended or failed) is the next save point; not every talk's end
    // (user 2026-11-30: save points only at the story's key points).
    const marked = judged.length > 0 || questLog.added.length + questLog.done.length + questLog.failed.length > 0;
    // The goal followed from now on is the writer's [목표:] (user 2026-12-01); the game no longer picks one when goals come or go.
    // When the writer closes the goal followed and its next goal opens, the next is followed: the writer's 끝남 carried out (G-focus, user 2026-12-03).
    const said = typeof data.focusGoal === 'string' ? data.focusGoal : '', was = currentGoalOf(current), handed = was && questLog.done.includes(was) ? questLog.quests.find(q => sameQuest(q, nextOpened(game, was))) : undefined;
    const focusTo = said ? questLog.quests.find(q => sameQuest(q, said)) || handed : handed;
    // Where people were last seen: the place this scene or talk is at (npcWhereabouts). 에드리아 was met in a talk at 7번 부두.
    const seenAt = current.scenePlace || (game.maps || []).find(m => m.id === current.mapId)?.pins.find(p => p.id === current.pinId)?.name || '';
    const seenNow = current.mode === 'talk' && current.talkNpc ? [current.talkNpc] : !current.mode ? stageNpcs : [];
    const npcSeen = seenAt && seenNow.length ? { npcSeen: { ...(current.npcSeen || {}), ...Object.fromEntries(seenNow.map(n => [n, seenAt])) } } : {};
    const result: Session = dismissTemps({ ...train(current, exercised), likedAt, storyNpcs: storyNpcsAfter(current, relationships), ...npcSeen, ...(marked ? { savePoint: true } : {}), ...(Array.isArray(data.settled) && data.settled.length ? { settled: withSettled(current.settled, data.settled) } : {}), ...(judged.length ? { beatNotes } : {}), choiceDest, choiceTalk, choiceFight, delivered, ...(spoken ? { heroRegister: { ...(current.heroRegister || {}), [partnerNow]: spoken } } : {}), ...(taskEnds ? { task: undefined } : {}), typed: undefined, ...(!current.mode ? { talkPurpose: talkTo && doing ? { npc: talkTo, action: doing, ...(sought ? { sought: true } : {}) } : undefined } : {}), ...(manaMax > 0 && !gritOf(game, current) && current.mode !== 'combat' && !settle ? { mana: Math.min(manaMax, (current.mana ?? manaMax) + Math.round(manaMax * MANA_REGEN_TURN)) } : {}), npcVoices, relationships: relationships.map(r => (current.relationships || []).some(p => p.id === r.id) ? { ...r, relation: relationOf(game, party, r) } : r), quests: questLog.quests, questGivers: questLog.givers, ...(focusTo ? { focus: focusTo, focusAt: current.log.length } : {}), reputation, characterGold, party, npcCombat, goalCompleted, sceneNpcs: stageNpcs, handledNpcs: debug ? handledNpcs.filter(n => !stageNpcs.includes(n)) : handledNpcs, combat, suggestedActions: nextActions, hp, inventory, flags, activeImageKey, ...(debugPin ? { pinId: debugPin.id } : {}),
      log: [...turnLog, ...(current.mode === 'combat' && current.combat?.round === 0 && combat ? [battleIntro(combat, hp, maxHpOf(game, current))] : []), ...(drinkNote ? [drinkNote] : []), ...(restNote ? [restNote] : []), ...(debugPin ? [`시스템: [테스트] ${debugPin.name}${josa(debugPin.name, '로')} 이동했습니다.`] : []), ...questLog.done.map((q, i) => `시스템: 목표 완료 — ${q}${questLog.doneGivers[i] ? ` (의뢰인 ${questLog.doneGivers[i]})` : ''}`), ...questLog.failed.map(q => `시스템: 목표 실패 — ${q}`), ...affectionNotes.map(n => `시스템: ${n}`), ...(repDelta ? [`시스템: 명성 ${formatReputation(repDelta)} (${reputation.toLocaleString('ko-KR')} · ${reputationRank(reputation)})`] : []), ...(goldDelta ? [`시스템: 골드 ${goldDelta > 0 ? '+' : ''}${goldDelta} (${goldWhy ? goldWhy + ' · ' : ''}보유 ${characterGold.toLocaleString('ko-KR')})`] : []), ...deserters.map(n => `시스템: ${n}${josa(n, '이')} 일행을 떠납니다.`),...questLog.added.map(q => `시스템: 새 목표 — ${q}`), ...(hp !== current.hp && !restNote && !drinkNote ? [`시스템: HP ${current.hp} → ${hp}`] : []),...(add.length ? [`시스템: 획득 — ${add.join(', ')}`] : []), ...(remove.filter((x: string) => !drunk.includes(x)).length ? [`시스템: 사용 — ${remove.filter((x: string) => !drunk.includes(x)).join(', ')}`] : []), ...(goalCompleted && !current.goalCompleted ? ['시스템: 최종 목표 달성 — 게임 완료'] : [])] });
    // Experience: deeds the GM recognised, plus every quest finished this turn.
    const lv = current.level || 1;
    // The writer's [성장] pays as written (G26, 2026-12-01): the game no longer lowers 사건 해결 by how long since the last one
    // or because the turn was a move. A map event's turn pays by its own rule.
    const eventPays = data.xpGain === 'event' && !event;
    const deed = data.xpGain === 'event' && !eventPays ? 'deed' : data.xpGain;
    // A finished goal brings the hero at least to the level the story's new progress calls for (storyLevel).
    const story = questLog.done.length ? storyProgress(game, { ...current, storyPoints: (current.storyPoints || 0) + storyPointsOf(game, questLog.done) }) : undefined;
    const catchUp = story ? xpToReach(lv, current.xp || 0, storyLevelAt(story.done / story.total)) : 0;
    // The ending turn grows the hero no further: the ending shows the hero as the final boss found them (user 2026-12-03).
    const earned = current.bossDown ? 0 : deedXp(deed, lv) + Math.max(questSum('xp'), catchUp);
    // Who comes along is the writer's [함께] (G10): a companion for good, or for the job followed now with "| 이번 일" (user 2026-12-01). Only the party's size is the game's.
    const comers = (Array.isArray(data.comesAlong) ? data.comesAlong : []).filter((c: { name?: unknown }) => typeof c?.name === 'string' && knownNpcs.includes(c.name)) as { name: string; stays: boolean }[];
    const joined = comers.reduce((s: Session, c) => (s.party || []).includes(c.name) || (s.party || []).length >= PARTY_LIMIT ? s : c.stays
      ? { ...s, party: [...(s.party || []), c.name], companions: joinedCompanions(s, c.name), log: [...s.log, `시스템: ${c.name}${josa(c.name, '이')} 동료가 되었습니다.`] }
      : joinTemp(s, c.name, currentGoalOf(s) || s.task?.text || ''), result);
    const full = comers.filter(c => !(joined.party || []).includes(c.name)).map(c => c.name);
    if (full.length) fx.notice = [fx.notice, `파티가 가득 차 ${full.join(', ')}${josa(full.at(-1)!, '은')} 함께 가지 못합니다.`].filter(Boolean).join(' · ');
    // Roll outcomes the writer brought back ([돌아옴], G13) leave the list; the rest wait for it.
    const echoed = Array.isArray(data.echoed) ? data.echoed.map((x: unknown) => String(x)) : [];
    if (echoed.length && joined.echoes?.length) joined.echoes = joined.echoes.filter(x => !echoed.some((e: string) => sameQuest(e, x.text) || e.includes(x.text)));
    const grown = withXp(game, { ...joined, npcPower: { ...(result.npcPower || {}), ...(data.npcPowers && typeof data.npcPowers === 'object' ? data.npcPowers : {}) } }, earned, questLog.done.length ? '퀘스트 완료' : '성장');
    const source = eventPays ? 'event' : questLog.done.length ? 'side' : 'other';
    const itemInfo = { ...(grown.session.itemInfo || {}) };
    gotItems.forEach((v: { name: string; kind?: unknown; desc?: unknown; skill?: unknown }, i: number) => {
      const name = v.name.trim();
      if (name.length > 80 || itemInfo[name]) return;
      const kind: ItemKind = typeof v.kind === 'string' && ['weapon', 'armor', 'accessory', 'item'].includes(v.kind) ? v.kind as ItemKind : infoOf(name).kind;
      const grade: Grade = (v as { story?: unknown }).story ? 0 : rollGrade(source, rewardBase(lv));
      itemInfo[name] = { grade, kind, desc: typeof v.desc === 'string' ? v.desc.trim().slice(0, 120) : undefined, skill: rollSkill(kind, grade, typeof v.skill === 'string' ? v.skill : '') };
    });
    // A goal that ends a story (a region story's last step, the finale) pays one piece of gear; the writer's own gift counts toward it.
    const extra: string[] = [], genre = defaultMapGenre(game);
    const owned = (n: string) => (grown.session.inventory || []).includes(n) || extra.includes(n);
    const grant = (grade: Grade, desc: string) => {
      const got = gearName(genre, randomGearKind(), grade, owned, Math.random, heroFits(game, current));
      // Everything of that grade is already in the bag: a healing potion instead of a copy.
      if (!got) { const p = POTIONS[genre] || POTIONS.fantasy; itemInfo[p.name] = { grade: 0, kind: 'item', desc: p.desc }; extra.push(p.name); return; }
      const { kind, name } = got;
      itemInfo[name] = { grade, kind, desc, skill: rollSkill(kind, grade, '') };
      extra.push(name);
    };
    const gmGear = add.filter(n => itemInfo[n] && itemInfo[n].kind !== 'item').length;
    const gearDue = questLog.done.map((q, i) => ({ src: questPays[i].gear, why: `「${q}」의 보수.` })).filter((x, i) => x.src && storyEnds(game, questLog.done[i]));
    for (let k = gmGear; k < Math.min(2, gearDue.length); k++) grant(rollGrade(gearDue[k].src!, rewardBase(lv)), gearDue[k].why);
    if (extra.length) grown.session = { ...grown.session, inventory: [...(grown.session.inventory || []), ...extra], log: [...grown.session.log, `시스템: 획득 — ${extra.map(n => `[${GRADE_LABELS[itemInfo[n].grade]}] ${n}`).join(', ')}`] };
    grown.session = withStory(game, grown.session, questLog.done);
    grown.session = { ...grown.session, itemInfo, equipped:Object.fromEntries(Object.entries(grown.session.equipped || {}).filter(([, n]) => n && (grown.session.inventory || []).includes(n))) };
    // Potions past POTION_LIMIT (a scene's [획득] or a drop) are left behind.
    if (potionsIn(grown.session.inventory, itemInfo) > POTION_LIMIT) grown.session = { ...grown.session, inventory: capPotions(grown.session.inventory || [], itemInfo) };
    grown.session = wearNew(game, grown.session, (grown.session.inventory || []).filter((n, i, all) => all.slice(0, i + 1).filter(x => x === n).length > (current.inventory || []).filter(x => x === n).length));
    if (questLog.done.length) fx.questClear = { quests: questLog.done.map((name, i) => ({ name, giver: questLog.doneGivers[i] || '' })), xp: earned, reputation: repDelta, total: reputation, gold: goldDelta, items: [...add, ...extra], levelFrom: current.level || 1, levelTo: grown.session.level || 1, next: currentGoalOf(grown.session) };
    else if (grown.levelsGained) fx.levelBurst = grown.session.level || 1;
    // Test command "레벨 50": jump straight to that level, with the stat growth those levels would have given, at full HP.
    const wantLevel = debug ? (typeof data.setLevel === 'number' && data.setLevel > 0 ? data.setLevel : Number((message.match(/(?:레벨|lv\.?)\s*(\d{1,3})/i) || [])[1]) || 0) : 0;
    if (wantLevel) {
      const target = Math.max(1, Math.min(MAX_LEVEL, Math.round(wantLevel)));
      const jumped = growStats(game, { ...grown.session, level: target, xp: 0 }, Math.max(0, target - (grown.session.level || 1)));
      grown.session = { ...jumped.session, hp: maxHpOf(game, jumped.session), log: [...jumped.session.log, `시스템: [테스트] 레벨 → Lv.${target} · 최대 HP ${maxHpOf(game, jumped.session)}`, ...(jumped.note ? [`시스템: ${jumped.note}`] : [])] };
      fx.levelBurst = target;
    }
    // A finished talk stays on screen with its last line and the end divider; only 대화 끝내기 closes it.
    // A finished talk is where the player usually takes on something (the 7번 부두 salvage job), so the director reads it now
    // and the current goal follows; before, the first main step stayed on screen for 20 entries of dock work.
    if (talkOver && current.talkNpc) return { ...fx, session: { ...grown.session, talkEnded: true, suggestedActions: [] }, settled: grown.session, major: true };
    // No death (user 2026-11-23): health run out outside a fight leaves the hero at 1.
    if (!grown.session.mode && grown.session.hp <= 0 && current.hp > 0) grown.session = { ...grown.session, hp: 1, log: [...grown.session.log, '시스템: 쓰러질 뻔했지만 간신히 버텼습니다 (HP 1)'] };
    if (settle) return { ...fx, session: grown.session, settled: grown.session, major: questLog.done.length > 0 };
    // The scene that wraps up a fight, a flight or a talk brings no foe: the next one waits for the player's own move
    // (a log had wolves right after goblins, a skeleton right after a spider, a thug right after a talk).
    // Turns that can change what comes next are read by the director at once: the player did something no choice offered,
    // a roll decided something, a goal moved, or someone's attitude crossed into another tier. Fights below count too.
    const offPlan = !current.mode && current.typed === true;
    const tierMoved = relationships.some(p => { const b = (current.relationships || []).find(r => r.id === p.id); return !!b && attitudeTier(b.affection).label !== attitudeTier(p.affection).label; });
    const settled = grown.session, major = data.majorScene === true || offPlan || !!diceResult || tierMoved || deserters.length > 0 || questLog.done.length + questLog.failed.length + questLog.added.length > 0;
    if (!grown.session.mode && !grown.session.goalCompleted) {
      // The final boss is the story's fight at 100% (storyFights): it comes out when the scene AI has it attack; it falling ends the game.
      const genre = defaultMapGenre(game);
      // A monster the GM set on the player, or an NPC who hates the player, means a fight with no talking first.
      // The scene AI's fight is the game's fight, opened as written (user 2026-11-30): the game used to drop or swap it (right
      // after a fight, in a safe place, a foe not of this step), and a scene ending on "바다뱀이 덤벼듭니다" was left with
      // no fight and no choices. Which foes it may bring is what it is given (writerFoes).
      const askedFoe = typeof data.ambush === 'string' && data.ambush ? findFoe(genre, data.ambush) : undefined;
      const ambush = askedFoe || (debug ? debugFoe(game, current, message) : undefined);
      // A person of this world the writer has attack (checks.ts lets only known names through) is the same threat, as a person.
      const person = !ambush && typeof data.ambush === 'string' && data.ambush && knownNpcs.includes(data.ambush) && !(grown.session.party || []).includes(data.ambush) ? data.ambush : '';
      if (person) return { ...fx, settled, major: true, session: { ...grown.session, threat: { npc: person, monster: false, told: true }, log: [...grown.session.log, `시스템: 습격! ${person}${josa(person, '이')} 덤벼듭니다.`] } };
      if (ambush) return { ...fx, settled, major: true, session: { ...grown.session, threat: { npc: ambush.name, monster: true, level: foeLevel(game, grown.session, ambush), ...(ambush.name === askedFoe?.name ? { told: true } : {}) }, log: [...grown.session.log, ambush.name === finalBoss(game) ? `시스템: 최종 보스 ${ambush.name}${josa(ambush.name, '이')} 모습을 드러냅니다!` : `시스템: 습격! ${ambush.name}${josa(ambush.name, '이')} 앞을 막아섭니다.`] } };
    }
  return { ...fx, session: grown.session, settled, major };
}
