'use client';


import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, BookOpen, Globe, Check, CheckCircle2, ChevronDown, ChevronRight, Dices, Download, Droplet, EyeOff, Flag, FolderOpen, Heart, Info, Moon, Sun, Coins, Image as ImageIcon, Map as MapIcon, MapPin as MapPinIcon, Footprints, MessageCircle, Package, Plus, Play, RotateCcw, ScrollText, Send, Shield, Swords, Zap, Settings2, Sparkles, Trash2, Upload, Users, X, Award , Skull, Trophy, Crown, Star, Store, Lock } from 'lucide-react';
import { shopStock, potionPrice, buyFromShop } from './_lib/shop';
import { applyReply } from './_lib/game/turn';
import type { GmBody } from './_lib/game/gm-contract';
import { beatGoal, type Beat } from './_lib/quest-beats';
import { REGION_QUESTS, type RegionQuest } from './_lib/regional-quests';
import GENRE_REF from './api/prompt/_lib/genre-reference.json';
import { mainSections } from './api/prompt/_lib/reference-builder';
import { GRADE_LABELS, KIND_LABELS, SKILLS, infoOf, gearOf, bonusText, skillText, enemyGear, gradeForTier, dropChance, rollSkill, randomGearKind, gearName, POTIONS, healShareOf, enemySkill, enemySkillText, type EnemySkill, type Grade, type ItemInfo, type ItemKind, type Equipped } from './_lib/items';
import { foeTraits } from './_lib/foe-traits';
import { foesOf, findFoe, trophyOf, foeImage, isFoeName, isDangerous, pickEncounter, foeInText, type Foe } from './_lib/monsters';
import { POWER_TIERS, MAX_POWER, MAX_LEVEL, foeLevelRange, enemyStats, levelBonus, gainXp, xpToNext, battleXp, deedXp, levelForTier, tierOfLevel, encounterLevel } from './_lib/progression';
import { mainPrologue } from './_lib/prologues';
import { searchHere, blankQuote, decisionNow, FLEE_REPUTATION, storyCastFull, CLASH_RECENT, RESPECT_WIN, INTERFERE_GAP, INTERFERE_CHANCE, asYou, questsDone, offerableJobs, rewardGuide, withRealm, worldLine, setOffWith, questStakes, manaless, renamePlaces, foundHere, NPC_LOOKS, metNames, routeFor, storyFights, laterMainSteps, gritOf, manaNow, heroFits, wearNew, rollOutcome, timeOfDay, junkOf, sellJunk, sellPrice, bestGear, playerPower, bossReady, bossOdds, bossShort, bossOpen, sealed, POTION_LIMIT, formatPower, fightOdds, foeCombat, spendStat, gmGoal, storyStatus, guideOf, GUIDES, preparedGoal, placePeople, personalStories, joinTemp, dismissTemps, refitHp, bossPlace, storyFoes, finalBoss, foeLevel, writerFoes, npcWhereabouts, mapRoute, weightOf, impactOf, checkDc, WEIGHT_LABEL, RuleItem, START_SECTION, extractRuleItems, combinedStartingItems, NpcPortrait, ImageRow, ImageColumn, ImageCell, Asset, MapPin, MapLink, BoardMap, DEFAULT_MAP_NAMES, GENRE_REF_KEY, cityPlaceCache, cityPlaces, cityOfPlace, replaceSection, refreshMainPrompt, defaultMapGenre, DEFAULT_MAP_PLACES, presetMaps, withoutAutoPortals, missingDefaultPins, rawPresetMaps, DEFAULT_PLAYER_MARKERS, playerPortraitSrc, playerMarkerSrc, createDefaultMaps, Relationship, InfoField, CharacterConfig, defaultCharacterConfig, relationshipTypes, characterPresets, normalizeCharacterConfig, statDisplayName, statDisplayValue, applyCharacterPreset, genrePresetPatch, minimalCharacterConfig, genreSystemSuggestions, PromptDraft, PromptDrafts, CustomPromptSection, DirectionOptions, promptSections, draftText, buildDraftPrompt, withExtras, DEFAULT_PROLOGUES, defaultPrologueImage, prologueText, prologueTitle, prologueImage, DEFAULT_PLACE_BACKGROUNDS, placeBackground, Game, CombatState, DiceCheck, DiceResult, StoryMemory, StoryHook, DirectorNotes, Session, View, Tab, initial, storageKey, legacyKey, databaseName, databaseVersion, openProjectDatabase, readProjectRecord, writeProjectRecord, deleteProjectRecord, PROMPT_LIMIT, MEMORY_KEEP_RECENT, DIRECTOR_EVERY, PLACE_SEEDS_V, MEMORY_BATCH, TALK_LIMIT, REVIVE_CHANCES, passedBy, defeatCost, AWAKEN_LEVELS, BLESSING, LOG_PAGE, isTalkStart, talkStartIndex, talkTurns, npcHistory, recentHistory, MAX_QUESTS, questsOf, scenesHere, currentGoalOf, QUEST_LENGTH, sameQuest, alikeQuest, startGold, applyQuests, AFFECTION_MIN, clampAffection, attitudeTier, PARTY_LIMIT, PARTY_THINK_MS, joinNeedText, joinNeed, REPUTATION_STEP, reputationScore, reputationRank, formatReputation, hashText, NPC_PROFILE_LIMIT, genreCast, knownNpcNames, npcProfiles, GAME_TYPES, COOPERATION, PROGRESSION, PLAY_TIMES, normalizeType, MAX_TAGS, makeId, renderLabeledMap, getStartingLocation, travelSteps, nearbyPins, AFTERMATH, GENERIC_PLACE, reachablePins, d, signed, abilityMod, clampInt, startCombat, Threat, debugFoe, HOSTILE_AFFECTION, CLASH_GAP, maxManaOf, maxHpOf, npcLevel, GROWTH_POINTS, growthFields, statLike, STRENGTH, train, growStats, levelUpRestore, withXp, TALK_ACCEPT, RANK_FLOORS, ALL_REGION_QUESTS, regionQuestsOf, regionWhere, inRegion, chaptersOpen, promptUpToAct, playerActs, turnsPlayed, regionDone, DICE_ROLL_MS, AUTO_BATTLE_LIMIT, SPELL_GAUGE, HP_REGEN_TURN, spellScale, combatStatsOf, autoBattleStep, fightEdge, QuestClear, mergeClear, INTRO_SECONDS, gifSeconds, battleIntro, affectionClass, josa, storyText, QUOTE, registerFor, TalkLine, parseTalk, historyLine, talkEntries, withPlayerLine, arrivalToMeet, LogItem, groupLog, DEFAULT_NPC_NAMES, defaultNpcImage, freshAsset, unknownNpcImage, npcImage, START_PROFILES, startValues, startStatLine, withStoryItems, wearStartGear, storyReplaces, makeSession, gestureMotion, tabs, itemTitle, sceneTime, infoMarks, wizardWorlds, BulkRuleSection, parseBulkRules, AFFECTION_MAX, AFFECTION_STEP, AGILITY, CHARM, MIND, SPELL_COST, MAGIC_RESIST, MANA_REGEN_ROUND, MANA_REGEN_TURN, INTRO_MAX_SECONDS, storyProgress, setSessionOwner, sessionKey } from './_lib/game/core';

/** Extract explicitly granted starting items without rewriting their authored wording. */
// Play map camera: the player marker stays in the middle and the map slides under it, zoomed in just far enough
// that every place reachable from here fits on screen (2.5× when nothing is linked yet, never wider than 1.4×).
// Pins and the marker are counter-scaled with --mapZoom so they keep their size.
// whole: the full map at its own size. Otherwise it follows the player, kept inside the map's edges: centred on a pin near the
// edge it showed empty space and cut the names there (그림우드, 해신의 섬; 2026-11-19 playtest).
function mapCamera(map: BoardMap, here: MapPin | undefined, reachable: string[], whole = false): React.CSSProperties {
  if (!here || whole) return { ['--mapZoom' as string]: 1 } as React.CSSProperties;
  const near = map.pins.filter(p => reachable.includes(p.id) && p.kind !== 'event');
  const span = (d: number[]) => Math.max(6, ...d) + 7;
  const zoom = near.length ? Math.min(4, Math.max(1.4, Math.min(44 / span(near.map(p => Math.abs(p.x - here.x))), 44 / span(near.map(p => Math.abs(p.y - here.y)))))) : 2.5;
  const keep = (at: number) => Math.min(0, Math.max(100 - 100 * zoom, 50 - at * zoom));
  return { transform: `translate(${keep(here.x)}%, ${keep(here.y)}%) scale(${zoom})`, ['--mapZoom' as string]: zoom } as React.CSSProperties;
}
// Browsers run all copies of one GIF address on one clock, so a cover already shown in the library would join mid-way.
// A fresh address starts it from the first frame, and the title screen lasts as long as one pass (a longer one can be clicked away).
// onDone(false) when the title screen starts, onDone(true) when it is through: a cut-in that starts with the page (the
// final boss's entrance on a reload) waits for it, or it played unseen under the title screen.
function PlayIntro({ cover, art, children, onDone }: { cover?: string; art?: string; children: React.ReactNode; onDone?: (done: boolean) => void }) {
  const src = cover || art || '';
  const isGif = /^data:image\/gif|\.gif(\?|$)/i.test(src);
  const [play, setPlay] = useState<{ src: string; seconds: number } | null>(isGif ? null : { src, seconds: INTRO_SECONDS });
  const [skipped, setSkipped] = useState(false);
  useEffect(() => { onDone?.(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (skipped) { onDone?.(true); return; } if (!play) return; const t = setTimeout(() => onDone?.(true), play.seconds * 1000); return () => clearTimeout(t); }, [play, skipped]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!isGif) return;
    let url = '', gone = false;
    (async () => {
      try {
        const bytes = new Uint8Array(await (await fetch(src)).arrayBuffer());
        url = URL.createObjectURL(new Blob([bytes], { type: 'image/gif' }));
        const img = new Image(); img.src = url; await img.decode();
        if (!gone) setPlay({ src: url, seconds: Math.min(INTRO_MAX_SECONDS, Math.max(INTRO_SECONDS, gifSeconds(bytes) + 0.4)) });
      } catch { if (!gone) setPlay({ src, seconds: INTRO_SECONDS }); }
    })();
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [src, isGif]);
  if (skipped) return null;
  return <div className={`playIntro${play ? '' : ' introWaiting'}${play && play.seconds > INTRO_SECONDS ? ' introSkippable' : ''}`} style={play ? { '--intro': `${play.seconds}s` } as React.CSSProperties : undefined} aria-hidden="true" onClick={() => { if (play && play.seconds > INTRO_SECONDS) setSkipped(true); }}>
    {play && <>
      <div className={`introArt${cover ? ' introArtCover' : ''}`}>{play.src && <img src={play.src} alt="" draggable={false}/>}</div>
      <div className="introCover">{cover ? <img src={play.src} alt="" draggable={false}/> : <div className="coverFallback"><Dices size={52}/><span>YOUR ADVENTURE AWAITS</span></div>}</div>
      {children}
      <i className="introFlash"/>
    </>}
  </div>;
}
const withAffectionColors = (text: string): React.ReactNode => { const parts = text.split(/(호감도 [+-]\d+)/); return parts.length === 1 ? text : parts.map((p, i) => i % 2 ? <b key={i} className={p.includes('+') ? 'affPos' : 'affNeg'}>{p}</b> : p); };
function StoryProse({ text }: { text: string }) {
  const blocks: { kind: 'heading' | 'speech' | 'narration'; text: string }[] = [];
  for (const raw of text.split(/\n+/)) {
    let p = raw.trim();
    const heading = p.match(/^【([^】]+)】\s*(.*)$/);
    if (heading) { blocks.push({ kind: 'heading', text: heading[1] }); p = heading[2].trim(); }
    // A quote the sentence runs on from (“사레타”라고 적혀) is a word in it, not a line: pulled out, the prose read "궤짝에는 라는 글씨가".
    const parts = p.split(QUOTE);
    let prose = '';
    const flush = () => { if (prose.trim()) blocks.push({ kind: 'narration', text: prose.trim() }); prose = ''; };
    parts.forEach((x, i) => { if (i % 2 && !/^[가-힣]/.test(parts[i + 1] || '')) { flush(); blocks.push({ kind: 'speech', text: x.slice(1, -1) }); } else prose += x; });
    flush();
  }
  return <>{blocks.map((b, i) => b.kind === 'heading' ? <div key={i} className="storyHeading">{b.text}</div>
    : b.kind === 'speech' ? <p key={i} className="storySpeech"><q className="storyQuote">{b.text}</q></p>
    : <p key={i} className="storyNarration">{b.text}</p>)}</>;
}
function PrologueOpening({game}:{game:Game}) {const image=prologueImage(game);return <div className="prologueOpening">{image&&<img className="prologueHero" src={image} alt={prologueTitle(game)}/>}<div className="prologueOpeningBody"><span className="prologueEyebrow">PROLOGUE</span><h3>{prologueTitle(game)}</h3><PrologueRichText text={prologueText(game)} game={game}/></div></div>;}

/** Shared renderer for prologue preview and the actual play log. */
function TypeText({ text, onDone }: { text: string; onDone?: () => void }) {
  const [shown, setShown] = useState(0);
  useEffect(() => { if (shown >= text.length) onDone?.(); }, [shown, text]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if ((typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)) { setShown(text.length); return; }
    setShown(0);
    const id = setInterval(() => setShown(n => { if (n >= text.length) { clearInterval(id); return n; } return n + 1; }), 28);
    return () => clearInterval(id);
  }, [text]);
  return <span className="typeText" onClick={() => setShown(text.length)}>{text.slice(0, shown)}{shown < text.length && <i className="typeCaret" aria-hidden="true"/>}</span>;
}
// The first time someone appears: their cut-in plays, then the talk/fight/ignore choice shows (the timer matches .cutInSweep).
// Lightning and embers for the final boss's entrance and its battle cut-in; fixed spots so a replay looks the same.
const BOSS_BOLTS = [{ left: '14%', delay: '0s' }, { left: '70%', delay: '.35s' }, { left: '42%', delay: '.7s' }];
const BOSS_STARS = [['18%', '30%', '.9s'], ['80%', '22%', '1.2s'], ['30%', '70%', '1.5s'], ['72%', '64%', '1.05s'], ['50%', '18%', '1.7s'], ['12%', '58%', '2s']];
const BossStars = () => <>{BOSS_STARS.map(([left, top, delay]) => <i key={left + top} className="bossStar" style={{ left, top, animationDelay: delay }}/>)}</>;
// Hazard bands that scroll across the top and bottom, as in mobile-game boss warnings.
const BossBands = ({ text }: { text: string }) => <>{['bossBandTop', 'bossBandBottom'].map(c => <div key={c} className={`bossBand ${c}`}><span>{Array.from({ length: 8 }, () => text).join('  ◆  ')}</span></div>)}</>;
const BossEmbers = () => <>{Array.from({ length: 16 }, (_, i) => <i key={i} className="bossEmber" style={{ '--x': `${(i * 37 + 5) % 100}%`, '--d': `${(i * 0.23) % 2}s`, '--s': `${0.6 + (i % 4) * 0.3}` } as CSSProperties}/>)}</>;
// The final boss's entrance (user, 2026-11-16: the last fight must feel like one): the screen goes dark, lightning
// strikes, the boss rises as a silhouette and flares into view inside a turning seal, and its name is struck in. 3.6s,
// then the threat panel stays as usual. Plays again on reload, like the other cut-ins.
function FinalBossIntro({ name, art, level, desc }: { name: string; art?: string; level: number; desc?: string }) {
  return <div className="cutIn bossIntro" aria-hidden="true">
    <i className="bossDark"/>
    <i className="bossRays"/>
    <i className="bossRunes"/>
    {art && <div className="bossArt"><img src={art} alt="" draggable={false}/></div>}
    {BOSS_BOLTS.map(b => <i key={b.left} className="bossBolt" style={{ left: b.left, animationDelay: b.delay }}/>)}
    <BossEmbers/><BossStars/>
    <BossBands text="WARNING  ·  FINAL BOSS"/>
    <div className="bossTitle"><small>최종 보스</small><b>{name}</b><span>Lv.{level}</span>{desc && <em>{desc}</em>}</div>
    <i className="bossFlash"/>
  </div>;
}
// All the beta's turns played (public beta): mobile-game style finish popup, pointing to the feedback form.
function TurnsOut({ total, onFeedback, onClose }: { total: number; onFeedback: () => void; onClose: () => void }) {
  return <div className="energyGate" role="dialog" aria-modal="true" aria-labelledby="turnsOutTitle"><div className="energyCard">
    <div className="energyRays" aria-hidden="true"/>
    <div className="energyIcon gold"><Trophy size={42}/></div>
    <small className="energyKicker">BETA COMPLETE</small>
    <h2 id="turnsOutTitle">모험 턴을 모두 썼어요!</h2>
    <p>베타에서 준비한 {total}턴을 끝까지 플레이해 주셨어요. 진행은 계정에 저장돼 있어요. 함께해 주셔서 정말 감사합니다!</p>
    <div className="energyStat"><Sparkles size={16}/><span>플레이한 턴</span><b>{total.toLocaleString('ko-KR')}</b></div>
    <button type="button" className="energyOk" onClick={onFeedback}><MessageCircle size={18}/> 소감 남기기</button>
    <button type="button" className="energyLater" onClick={onClose}>나중에</button>
  </div></div>;
}
function GameClear({ game, boss, level, acts, gold, onFeedback, onClose }: { game: string; boss: string; level: number; acts: number; gold: number; onFeedback?: () => void; onClose: () => void }) {
  return <div className="clearGate" role="dialog" aria-modal="true" aria-labelledby="gameClearTitle">
    <div className="clearConfetti" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ '--i': i, left: `${(i * 37) % 100}%`, animationDelay: `${-((i * 0.53) % 2.6)}s` } as React.CSSProperties}/>)}</div>
    <div className="clearCard">
      <div className="energyRays" aria-hidden="true"/>
      <div className="clearCrown"><Crown size={46}/></div>
      <h2 id="gameClearTitle" className="clearTitle" aria-label="GAME CLEAR">{'GAME CLEAR'.split('').map((ch, i) => <span key={i} style={{ animationDelay: `${0.35 + i * 0.06}s` }}>{ch === ' ' ? ' ' : ch}</span>)}</h2>
      <div className="clearStars" aria-hidden="true">{[0, 1, 2].map(i => <Star key={i} size={34} style={{ animationDelay: `${1.1 + i * 0.18}s` }}/>)}</div>
      <p><b>{game}</b><br/>{boss ? `${boss}${josa(boss, '을')} 쓰러뜨리고 이야기를 끝맺었어요.` : '이야기를 끝까지 마쳤어요.'}</p>
      <div className="clearStats">
        <div><small>최종 레벨</small><b>Lv.{level}</b></div>
        <div><small>턴</small><b>{acts.toLocaleString('ko-KR')}</b></div>
        <div><small>골드</small><b>{gold.toLocaleString('ko-KR')}</b></div>
      </div>
      <button type="button" className="energyOk" onClick={onClose}><BookOpen size={18}/> 엔딩 보기</button>
      {onFeedback && <button type="button" className="energyLater" onClick={onFeedback}>소감 남기기</button>}
    </div>
  </div>;
}
// The ending screen that stays once the 후일담 is read (user 2026-12-03: a mobile game's clear screen, not a plain one).
function EndingScreen({ game, session, epilogue, onNew, onLeave, leaveLabel, onFeedback }: { game: Game; session: Session; epilogue?: string; onNew: () => void; onLeave: () => void; leaveLabel: string; onFeedback?: () => void }) {
  const boss = finalBoss(game) || '', art = prologueImage(game), rep = session.reputation || 0, party = session.party || [];
  const title = session.characterValues?.realm || START_PROFILES[game.wizardStart || '']?.job || '모험가';
  const stats: [React.ReactNode, string, string][] = [
    [<Star key="l" size={16}/>, '최종 레벨', `Lv.${session.level || 1}`], [<Swords key="p" size={16}/>, '전투력', formatPower(playerPower(game, session))],
    [<Footprints key="a" size={16}/>, '턴', turnsPlayed(session).toLocaleString('ko-KR')], [<Coins key="g" size={16}/>, '골드', (session.characterGold ?? 0).toLocaleString('ko-KR')],
    [<Award key="r" size={16}/>, '명성', reputationRank(rep)], [<Users key="c" size={16}/>, '동료', `${party.length}명`]];
  return <div className="endingGate" role="dialog" aria-modal="true" aria-labelledby="endingTitle">
    {art && <img className="endingBackdrop" src={art} alt="" aria-hidden="true"/>}
    <div className="endingSparks" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--i': i, left: `${(i * 53) % 100}%` } as React.CSSProperties}/>)}</div>
    <div className="endingCard">
      <div className="endingArt">{art && <img src={art} alt=""/>}<span className="endingRibbon">STORY CLEAR</span></div>
      <div className="endingHero">
        <div className="endingPortrait"><img src={playerPortraitSrc(game)} alt="플레이어 캐릭터"/><span>Lv.{session.level || 1}</span></div>
        <small>{title}</small>
      </div>
      <h2 id="endingTitle" className="endingTitle">THE END</h2>
      <p className="endingGame">{game.name}</p>
      {boss && <p className="endingBoss"><Trophy size={15}/> {boss} 토벌</p>}
      {epilogue && <blockquote className="endingQuote">{epilogue}</blockquote>}
      <div className="endingStats">{stats.map(([icon, label, value]) => <div key={label}>{icon}<small>{label}</small><b>{value}</b></div>)}</div>
      {party.length > 0 && <div className="endingParty">{party.map(n => <span key={n}>{n}</span>)}</div>}
      <button type="button" className="energyOk" onClick={onNew}><RotateCcw size={18}/> 새 모험 시작</button>
      <div className="endingLinks"><button type="button" className="energyLater" onClick={onLeave}>{leaveLabel}</button>{onFeedback && <button type="button" className="energyLater" onClick={onFeedback}>소감 남기기</button>}</div>
    </div>
  </div>;
}
function NpcCutIn({ npc, art, onDone }: { npc: string; art?: string; onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 1250); return () => clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="cutIn cutInSweep" aria-hidden="true">
    <i className="cutInScrim"/>
    <div className="cutInBand"><i className="cutInHalftone"/><i className="cutInSpeed"/></div>
    <i className="cutInSpark"/><i className="cutInSpark"/><i className="cutInSpark"/><i className="cutInSpark"/>
    {art && <div className="cutInPortrait"><img src={art} alt="" draggable={false}/></div>}
    <div className="cutInPlate"><small>첫 만남</small><b>{npc}</b></div>
  </div>;
}
function TalkBubble({ t, image, typing = false, onTyped }: { t: TalkLine; image?: string; typing?: boolean; onTyped?: () => void }) {
  // Talk reads like a messenger chat: narration from older saves is hidden and gestures only drive the sprite motion.
  if (t.speaker === 'scene') return null;
  if (t.speaker === 'cue') return <div className="talkCue">{t.line}</div>;
  if (t.speaker === 'me') return <div className="talkRow talkMe"><div className="talkBubbleBox">{t.line}</div></div>;
  return <div className="talkRow talkNpc"><span className="talkAvatar">{image ? <img src={image} alt=""/> : t.name.slice(0, 1)}</span><div className="talkBody"><span className="talkName">{t.name}</span><div className="talkBubbleBox" aria-label={t.line}>{typing ? <TypeText key={t.line} text={t.line} onDone={onTyped}/> : t.line}</div></div></div>;
}
function PrologueRichText({text,game}:{text:string;game:Game}) {
  const tokens = text.split(/(\{\{\s*img\s*::[^{}\n]+::[^{}\n]+\}\})/g);
  const inlineTagged=new Set([...text.matchAll(/\{\{\s*img\s*::([^:{}]+)::/g)].map(x=>x[1].trim()));
  const present=(game.npcPortraits||[]).filter(n=>n.image&&!inlineTagged.has(n.name)&&new RegExp(`(^|[^가-힣])${n.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}(?=[^가-힣]|$)`).test(text));
  return <div className="prologueRichText">{present.slice(0,2).map(n=><figure key={n.id} className="prologueInlineImage"><img src={freshAsset(n.image)} alt={n.name} loading="lazy"/></figure>)}{tokens.map((token,index)=>{
    const match = /^\{\{\s*img\s*::([^{}\n]+)::([^{}\n]+)\}\}$/.exec(token);
    if (!match) return token ? <span key={index} className="prologueTextSegment">{token}</span> : null;
    const category=match[1].trim(), situation=match[2].trim();
    const portrait=(game.npcPortraits||[]).find(n=>n.name===category||n.id===category);
    if(portrait?.image && (situation==='기본'||situation==='default'))return <figure key={index} className="prologueInlineImage"><img src={portrait.image} alt={portrait.name} loading="lazy"/></figure>;
    const row=(game.imageRows||[]).find(r=>r.name.trim()===category);
    const column=(game.imageColumns||[]).find(c=>c.name.trim()===situation);
    const cell=(game.imageCells||[]).find(c=>c.rowId===row?.id&&c.columnId===column?.id&&!!c.image);
    return cell ? <figure key={index} className="prologueInlineImage"><img src={cell.image} alt={`${category} · ${situation}`} loading="lazy"/></figure> : null;
  })}</div>;
}

// What a foe brings to a fight: its strength tier plus the gear it wears, and its unique skill.
function FoeCard({ game, name, tier: baseTier, level, desc, boss, final }: { game: Game; name: string; tier: number; level?: number; desc?: string; boss?: boolean; final?: boolean }) {
  const tier = level ? tierOfLevel(level) : Math.max(1, Math.min(MAX_POWER, baseTier));
  // The fight's own numbers (startCombat), the final boss's strength included (finaleScale).
  const c = foeCombat({ npc: name, monster: true }, tier, level ?? levelForTier(tier), boss, game), skill = enemySkill(name, tier), grade = gradeForTier(tier);
  return <div className={`foeCard${final ? ' foeCardFinal' : ''}`}>
    {final && <div className="foeFinalTag">최종 보스 · Lv.{level ?? levelForTier(tier)}</div>}
    {desc && <p className="foeDesc">{desc}</p>}
    <div className="foeStats"><span>체력 <b>{c.enemyMaxHp.toLocaleString('ko-KR')}</b></span><span>공격 <b>{c.enemyDamage}</b></span><span>방어 <b>{c.enemyDc}</b></span><span className={`grade${grade}`}>장비 <b>{GRADE_LABELS[grade]}</b></span></div>
    {skill && <div className="foeSkill"><Zap size={13}/> 고유 능력 · {enemySkillText(skill)}</div>}
    {(b => b && <div className="foeSkill">{({ tough: '체력형 — 체력이 많고 한 방은 약함', fierce: '공격형 — 한 방이 세고 체력은 적음', swift: '민첩형 — 맞히기 어렵고 잘 맞힘' } as const)[b]}</div>)(foeTraits(name)?.build)}
  </div>;
}
// Details of one inventory item: grade, kind, bonuses, skill, description, and equip/unequip for gear.
// on: this very copy is the equipped one. A second copy of an equipped item can't be equipped on top of it.
function ItemCard({ name, session, on, onEquip, onUse, onDiscard, maxHp, onClose }: { name: string; session: Session; on: boolean; onEquip?: (item: string) => void; onUse?: (item: string) => void; onDiscard?: () => void; maxHp: number; onClose: () => void }) {
  const heal = Math.round(maxHp * healShareOf(name, infoOf(name, session.itemInfo)));
  const it = infoOf(name, session.itemInfo), bonus = bonusText(it, name), gear = it.kind !== 'item';
  const worn = gear ? session.equipped?.[it.kind as Exclude<ItemKind, 'item'>] : undefined;
  const twin = !on && worn === name;
  return <div className={`itemCard grade${it.grade}`}>
    <div className="itemCardHead"><span>[{GRADE_LABELS[it.grade]}] {KIND_LABELS[it.kind]}{on ? ' · 장착 중' : ''}</span><button type="button" aria-label="닫기" onClick={onClose}><X size={13}/></button></div>
    <strong>{name}</strong>
    {bonus ? <div className="itemCardStats">{bonus.split(' · ').map(b => <span key={b}>{b}</span>)}</div> : gear && <div className="itemCardNone">추가 능력치 없음</div>}
    {it.skill && <div className="itemCardSkill"><Zap size={12}/> {skillText(it)}</div>}
    {it.desc && <p>{it.desc}</p>}
    {heal > 0 && onUse && <button type="button" className="itemCardEquip" disabled={session.hp >= maxHp} onClick={() => onUse(name)}>{session.hp >= maxHp ? 'HP가 가득 찼습니다' : `사용 (HP +${heal})`}</button>}
    {gear && onEquip && (twin ? <div className="itemCardNone">같은 장비를 이미 장착하고 있습니다.</div> : <button type="button" className="itemCardEquip" onClick={() => onEquip(name)}>{on ? '장착 해제' : worn ? `장착 (${worn} 대신)` : '장착'}</button>)}
    {onDiscard && <button type="button" className="itemCardDiscard" onClick={onDiscard}>버리기</button>}
  </div>;
}
// A person's strength is known once fought (npcCombat) or met (their sheet's tier, npcPower). A stranger the scene AI has not
// rated yet has no numbers until its reply (enemyMaxHp 0, shown as "?"), never stand-ins (user 2026-12-03).
const personFight = (c: CombatState, s: Session): CombatState => {
  const known = s.npcCombat?.[c.npc], power = s.npcPower?.[c.npc];
  return known ? readied(c, known) : power ? readied(c, { power }) : c;
};
// The fight's real numbers before it begins: startCombat also marks it begun (round 1), and the scene's reply still has to
// open it at round 0 (its opening line, the auto battle).
const readied = (c: CombatState, enemy: Parameters<typeof startCombat>[1], g?: Game): CombatState => ({ ...startCombat(c, enemy, g), round: 0 });
// The game's own yes/no window in place of the browser's window.confirm (user 2026-12-03: it looked out of place).
// A response that means the server itself wasn't reached: Cloudflare's tunnel errors (502~504, 52x/530 when this PC's server is down).
const unreachable = (status: number) => status === 502 || status === 503 || status === 504 || (status >= 520 && status <= 530);
const OFFLINE = () => Object.assign(new Error('서버에 연결할 수 없습니다.'), { offline: true });
// The 상점 hint's answer per hero state: bossShort measures 전투력 (fights played out), too slow to run on every render.
const shopHints = new Map<string, boolean>();
const shopHintOf = (key: string, work: () => boolean) => { if (!shopHints.has(key)) shopHints.set(key, work()); return shopHints.get(key)!; };
type Ask = { icon: React.ReactNode; title: string; text?: string; items?: string[]; ok: string; alone?: boolean; tone: 'good' | 'danger'; done: (yes: boolean) => void };
function ConfirmBox({ ask, onAnswer }: { ask: Ask; onAnswer: (yes: boolean) => void }) {
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onAnswer(false); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [onAnswer]);
  return <div className="askBackdrop" onClick={e => { if (e.target === e.currentTarget) onAnswer(false); }}>
    <div className={`askBox ${ask.tone}`} role="alertdialog" aria-modal="true" aria-labelledby="ask-title">
      <span className="askIcon">{ask.icon}</span>
      <h2 id="ask-title">{ask.title}</h2>
      {ask.text && <p>{ask.text}</p>}
      {!!ask.items?.length && <ul className="askItems">{ask.items.map((n, i) => <li key={i}>{n}</li>)}</ul>}
      <div className="askActions">
        {!ask.alone && <button type="button" className="askNo" autoFocus={ask.tone === 'danger'} onClick={() => onAnswer(false)}>취소</button>}
        <button type="button" className="askYes" autoFocus={ask.tone === 'good'} onClick={() => onAnswer(true)}>{ask.ok}</button>
      </div>
    </div>
  </div>;
}
// The big cities' shop window: gear by kind with what it does to 전투력 against what is worn, the next grade locked
// with its level, and potions. Prices and stock come from shop.ts.
type ShopTab = 'all' | 'weapon' | 'armor' | 'accessory' | 'item';
function ShopPanel({ game, session, city, onBuy, onSellJunk, onClose }: { game: Game; session: Session; city: string; onBuy: (name: string, info: ItemInfo, price: number) => void; onSellJunk: () => void; onClose: () => void }) {
  const [tab, setTab] = useState<ShopTab>('all');
  const [bought, setBought] = useState<{ name: string; key: number } | null>(null);
  const genre = defaultMapGenre(game), level = session.level || 1, gold = session.characterGold ?? startGold(game), inv = session.inventory || [];
  const stock = shopStock(genre, level, heroFits(game, session), n => inv.includes(n));
  const potion = POTIONS[genre] || POTIONS.fantasy, pPrice = potionPrice(level), pCount = inv.filter(n => n === potion.name).length;
  const power = playerPower(game, session), junk = junkOf(game, session);
  const gain = (name: string, info: ItemInfo) => playerPower(game, { ...session, inventory: [...inv, name], itemInfo: { ...(session.itemInfo || {}), [name]: info }, equipped: { ...(session.equipped || {}), [info.kind]: name } }) - power;
  const buy = (name: string, info: ItemInfo, price: number) => { onBuy(name, info, price); const key = Date.now(); setBought({ name, key }); setTimeout(() => setBought(b => b?.key === key ? null : b), 1400); };
  const tabs: [ShopTab, string][] = [['all', '전체'], ['weapon', '무기'], ['armor', '방어구'], ['accessory', '장신구'], ['item', '소모품']];
  const shown = tab === 'item' ? [] : stock.filter(r => tab === 'all' || r.row[1] === tab);
  return <div className="shopBackdrop" role="dialog" aria-modal="true" aria-labelledby="shop-title" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="shopModal">
      <header className="shopHead">
        <span className="shopSign"><Store size={22}/></span>
        <div><h2 id="shop-title">{city} 상점</h2><small>Lv.{level} · 레벨이 오르면 더 좋은 장비가 들어옵니다</small></div>
        <span className="shopGold"><Coins size={16}/> {gold.toLocaleString('ko-KR')}</span>
        <button type="button" className="shopClose" aria-label="상점 닫기" onClick={onClose}><X size={18}/></button>
      </header>
      <div className="shopTabs" role="tablist">{tabs.map(([k, label]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{label}</button>)}</div>
      {/* The bag's bulk sale, here too (user 2026-12-01). */}
      {junk.length > 0 && <button type="button" className="shopSellJunk" onClick={onSellJunk}><Coins size={16}/> 안 쓰는 장비 {junk.length}개 팔기 <b>+{junk.reduce((t, n) => t + sellPrice(infoOf(n, session.itemInfo)), 0).toLocaleString('ko-KR')}골드</b></button>}
      <div className="shopGrid">
        {(tab === 'all' || tab === 'item') && <div className="shopCard grade0 shopPotion">
          <div className="shopCardTop"><span className="shopBadge">소모품</span>{pCount > 0 && <span className="shopOwned">보유 {pCount}</span>}</div>
          <span className="shopIcon"><Heart size={26}/></span>
          <strong>{potion.name}</strong>
          <p>{potion.desc}</p>
          {pCount >= POTION_LIMIT ? <button type="button" className="shopBuy" disabled>최대 {POTION_LIMIT}개</button> : <button type="button" className="shopBuy" disabled={gold < pPrice} onClick={() => buy(potion.name, { grade: 0, kind: 'item', desc: potion.desc }, pPrice)}><Coins size={14}/> {pPrice.toLocaleString('ko-KR')}</button>}
          {bought?.name === potion.name && <span key={bought.key} className="shopPop">구매 완료!</span>}
        </div>}
        {shown.map(({ row, price, locked }) => {
          const [name, kind, grade] = row, info: ItemInfo = { grade, kind, desc: `${city} 상점에서 산 장비.`, ...(row[7] ? { skill: { id: row[7], name: row[8] || SKILLS[row[7]].label } } : {}) };
          const up = locked ? 0 : gain(name, info), worn = session.equipped?.[kind];
          return <div key={name} className={`shopCard grade${grade}${locked ? ' shopLocked' : ''}${grade >= 3 ? ' shopShine' : ''}`}>
            <div className="shopCardTop"><span className="shopBadge">{GRADE_LABELS[grade]}</span><span className="shopKind">{KIND_LABELS[kind]}</span></div>
            <span className="shopIcon">{kind === 'weapon' ? <Swords size={26}/> : kind === 'armor' ? <Shield size={26}/> : <Sparkles size={26}/>}</span>
            <strong>{name}</strong>
            <div className="shopStats">{bonusText(info, name).split(' · ').filter(Boolean).map(b => <span key={b}>{b}</span>)}</div>
            {info.skill && <div className="shopSkill"><Zap size={12}/> {skillText(info)}</div>}
            {locked ? <div className="shopLock"><Lock size={15}/> Lv.{locked} 해금</div> : <>
              <div className={`shopPower${up > 0 ? ' up' : up < 0 ? ' down' : ''}`}>전투력 {up > 0 ? `▲ ${formatPower(up)}` : up < 0 ? `▼ ${formatPower(-up)}` : '변화 없음'}{worn && <small>{worn} 대비</small>}</div>
              <button type="button" className="shopBuy" disabled={gold < price} onClick={() => buy(name, info, price)}><Coins size={14}/> {price.toLocaleString('ko-KR')}</button>
            </>}
            {bought?.name === name && <span key={bought.key} className="shopPop">구매 완료!</span>}
          </div>;
        })}
        {tab !== 'item' && !shown.length && <p className="shopEmpty">지금 살 수 있는 장비를 모두 가지고 있습니다.</p>}
      </div>
    </div>
  </div>;
}
// Health going up outside a fight (resting, a potion, a level-up) shows: a green +N rises from the bar and the bar glows.
function useHealPop(session:Session){
 const lastHp=useRef(session.hp);const [heal,setHeal]=useState<{n:number;key:number}|null>(null);
 useEffect(()=>{const d=session.hp-lastHp.current;lastHp.current=session.hp;if(d>0&&session.mode!=='combat'){const key=Date.now();setHeal({n:d,key});const t=setTimeout(()=>setHeal(h=>h?.key===key?null:h),1600);return()=>clearTimeout(t);}},[session.hp,session.mode]);
 return heal;
}
function PlayStatus({game,session,place,region}:{game:Game;session:Session;place:string;region?:string}) {
 const c=game.characterConfig || defaultCharacterConfig();
 const heal=useHealPop(session);
 const maxHp=maxHpOf(game,session),maxMp=maxManaOf(game,session),mp=manaNow(game,session),level=session.level||1,maxed=level>=MAX_LEVEL,need=xpToNext(level),rep=session.reputation||0,time=sceneTime(session.log);
 return <section className="playStatus" aria-label="플레이어 상태">
  {c.sections.character&&<>
   {/* One portrait only: its mood follows the moment (a fight, a threat, badly hurt) until posed art exists. */}
   <img className={`statusPortrait${session.mode==='combat'||session.threat?' mood-tense':session.hp<maxHp*0.3?' mood-hurt':''}`} src={playerPortraitSrc(game)} alt="" draggable={false}/>
   <div className="statusWho"><strong>Lv.{level} {c.initialName||'모험가'}</strong><small>EXP {maxed?'MAX':`${(session.xp||0).toLocaleString('ko-KR')} / ${need.toLocaleString('ko-KR')}`}</small><div className="statusTrack statusExp"><i style={{width:`${maxed?100:Math.min(100,(session.xp||0)/need*100)}%`}}/></div></div>
   {game.showHpBar!==false&&<div className={`statusVital statusHp${heal?' vitalHeal':''}`}><Heart size={22}/><div><span>HP {session.hp} / {maxHp}</span>{heal&&<b className="healPop" key={heal.key}>+{heal.n}</b>}<div className="statusTrack"><i style={{width:`${Math.max(0,Math.min(100,session.hp/Math.max(1,maxHp)*100))}%`}}/></div></div></div>}
   {maxMp>0&&<div className="statusVital statusMp"><Droplet size={22}/><div><span>MP {mp} / {maxMp}</span><div className="statusTrack"><i style={{width:`${mp/maxMp*100}%`}}/></div></div></div>}
   <div className={`statusFact${rep<0?' infamy':''}`}><Award size={20}/><span>명성 <b>{rep.toLocaleString('ko-KR')}</b></span><em>{reputationRank(rep)}</em></div>
   <div className="statusFact"><Swords size={20}/><span>전투력 <b>{formatPower(playerPower(game, session))}</b></span></div>
   <div className="statusFact"><Coins size={20}/><span>골드 <b>{(session.characterGold??c.initialGold).toLocaleString('ko-KR')}</b></span></div>
  </>}
  {(()=>{const p=storyProgress(game,session);return p&&<div className="statusVital statusStory" role="progressbar" aria-label="이야기 진행률" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.percent} title={`${p.done}/${p.total}단계`}><BookOpen size={22}/><div><span>이야기 {p.percent}%</span><div className="statusTrack storyTrack"><i style={{width:`${p.percent}%`}}/></div></div></div>;})()}
  <div className="statusFact statusPlace"><MapPinIcon size={20}/><span><b>{place||'위치 미지정'}</b>{region&&<small>{region}</small>}</span></div>
  {time&&<div className="statusTime">{/밤|새벽|저녁|황혼|심야|자정/.test(time)?<Moon size={18}/>:<Sun size={18}/>}<span>{time}</span></div>}
 </section>;
}
// Why npc can't be asked to join right now ('' when they can); the 파티 권유 button is greyed out with this as its tooltip.
// Only someone here can be asked: on stage, met at this place, or living here.
function inviteBlock(game: Game, s: Session, npc: string) {
  if (s.goalCompleted) return '진행 중인 장면이 끝난 뒤 권유할 수 있습니다.';
  if ((s.party || []).length >= PARTY_LIMIT) return `파티는 최대 ${PARTY_LIMIT}명까지입니다. 먼저 동료 한 명과 헤어지세요.`;
  // Below the join bar the button is off (user 2026-12-01); the bar itself shows under it (joinNeedText).
  const need = joinNeed(game, npc), liking = (s.relationships || []).find(r => r.name === npc)?.affection ?? 0;
  if (liking < need.affection || (s.reputation || 0) < need.reputation) return `합류 기준(${joinNeedText(game, npc)})에 아직 못 미칩니다.`;
  const lives = npcWhereabouts(game, s)[npc];
  if (!(s.sceneNpcs || []).includes(npc) && !(s.handledNpcs || []).includes(npc) && !(lives && regionWhere(game, s).includes(lives))) return `${npc}${josa(npc, '은')} 지금 여기 없습니다.${lives ? ` ${lives}${josa(lives, '로')} 찾아가 권유하세요.` : ' 다시 만났을 때 권유하세요.'}`;
  return '';
}
// The relationship tab shows RELATION_SHOWN people: companions first, then whoever was met most recently (last named in the
// log). Everyone met stays in the save; someone met again moves back up (user 2026-11-23).
const RELATION_SHOWN = 5;
const shownRelations = (s: Session) => {
  const party = s.party || [], seen = (name: string) => { for (let i = s.log.length - 1; i >= 0; i--) if (s.log[i].includes(name)) return i; return -1; };
  return (s.relationships || []).map(p => ({ p, at: party.includes(p.name) ? Infinity : seen(p.name.trim()) })).sort((a, b) => b.at - a.at).slice(0, RELATION_SHOWN).map(x => x.p);
};
function CharacterPanel({game,session,portrait,onInvite,onLeave,onTalk,onEquip,onUse,onDiscard,onSellJunk,locked=false,visible,fresh=[],onSeen}:{game:Game;onSellJunk?:()=>void;session:Session;portrait?:string;locked?:boolean;onTalk?:(npc:string)=>void;onEquip?:(item:string)=>void;onUse?:(item:string)=>void;onDiscard?:(item:string,index:number)=>void;onInvite?:(npc:string)=>void;onLeave?:(npc:string)=>void;visible?:boolean;fresh?:string[];onSeen?:(keys:string[])=>void}) {
 const c=game.characterConfig || defaultCharacterConfig();
 const heal=useHealPop(session);
 const hasStartingItems = combinedStartingItems(game.prompt || '', game.startingEquipment || '').length > 0;
 const tabs=([['stats','능력치'],['inventory','인벤토리'],['status','상태'],['relationships','관계도']] as const).filter(([key])=>key==='relationships' ? c.sections.relationships !== false : (c.sections[key] || (key==='inventory' && (hasStartingItems || c.sections.equipment))));
 const [active,setActive]=useState<string>('stats');
 // Items are told apart by inventory position, since two copies can share a name. Only the first copy counts as the
 // equipped one (equipped stores names); picked keeps the name too, so a shifted inventory drops the selection.
 const inv=session.inventory||[];
 const [picked,setPicked]=useState<{i:number;name:string}|null>(null);
 const pickedItem=picked&&inv[picked.i]===picked.name?picked.name:null;
 const pick=(i:number)=>i>=0&&setPicked(p=>p&&p.i===i&&inv[i]===p.name?null:{i,name:inv[i]});
 const isEquipped=(item:string,i:number)=>Object.values(session.equipped||{}).includes(item)&&inv.indexOf(item)===i;
 const selected=tabs.some(([key])=>key===active)?active:tabs[0]?.[0];
 // The open tab counts as seen, and so does everything without a tab of its own (the quest log is always on show).
 useEffect(()=>{ if(visible&&onSeen)onSeen(Object.keys(infoMarks(session)).filter(k=>k===selected||!tabs.some(([key])=>key===k))); },[visible,selected,fresh.join()]);
 if(!c.sections.character && tabs.length===0)return null;
 return <div className="characterPanel"><div className="characterPanelHeading"><strong>플레이어 정보</strong><span>게임별 설정</span></div>

 {session.goalCompleted && <div className="characterGoal"><strong>게임 완료</strong> <span>최종 목표를 달성했습니다. 엔딩이 확정되었습니다.</span></div>}
 {c.sections.character&&<div className={`characterSummary${heal?' healGlow':''}`} key={heal?`h${heal.key}`:'h'}>{portrait&&<img className="characterPortrait" src={portrait} alt="플레이어 캐릭터"/>}<div className="characterIdentity"><strong>{c.initialName || '모험가'}</strong><small>{[c.initialRace,START_PROFILES[game.wizardStart || '']?.job || c.initialJob].filter(Boolean).join(' · ')}</small>{game.showHpBar !== false && <div className={`characterVitals${heal?' vitalHeal':''}`}><span>HP {session.hp}/{maxHpOf(game, session)}</span>{heal&&<b className="healPop" key={heal.key}>+{heal.n}</b>}<div className="characterVitalTrack"><i style={{width:`${Math.max(0,Math.min(100,session.hp/Math.max(1,maxHpOf(game, session))*100))}%`}}/></div></div>}{maxManaOf(game, session) > 0 && (() => { const mm = maxManaOf(game, session), mp = Math.min(mm, session.mana ?? mm); return <div className="characterVitals characterMp"><span>MP {mp}/{mm}</span><div className="characterVitalTrack"><i style={{width:`${mp / mm * 100}%`}}/></div></div>; })()}<div className="characterLevel"><b>Lv.{session.level || 1}{(session.level || 1) >= MAX_LEVEL ? ' (MAX)' : ''}</b></div><div className="characterVitals characterExp"><span>EXP {(session.level || 1) >= MAX_LEVEL ? 'MAX' : `${(session.xp || 0).toLocaleString('ko-KR')} / ${xpToNext(session.level || 1).toLocaleString('ko-KR')}`}</span><div className="characterVitalTrack"><i style={{width:`${(session.level || 1) >= MAX_LEVEL ? 100 : Math.min(100, (session.xp || 0) / xpToNext(session.level || 1) * 100)}%`}}/></div></div><div className="characterReputation power"><Swords size={16}/><span>전투력</span><b>{formatPower(playerPower(game, session))}</b></div><div className={`characterReputation${(session.reputation || 0) < 0 ? ' infamy' : ''}`}><Award size={16}/><span>명성</span><b>{(session.reputation || 0).toLocaleString('ko-KR')}</b><em>{reputationRank(session.reputation || 0)}</em></div><div className="characterReputation gold"><Coins size={16}/><span>골드</span><b>{(session.characterGold ?? c.initialGold).toLocaleString('ko-KR')}</b></div>{(() => { const cs = combatStatsOf(game, session), sign = (n: number) => `${n >= 0 ? '+' : ''}${n}`; return <div className="characterCombat" aria-label="전투 능력">
  <div><span>공격 명중</span><b>{sign(cs.hit)}</b></div>
  <div><span>{cs.gear.caster ? '지팡이 타격' : '공격 피해'}</span><b>{cs.gear.caster ? `${Math.max(1, 1 + cs.strength)}~${Math.max(1, 4 + cs.strength)}` : `${cs.blow[0]}~${cs.blow[1]}`}</b></div>
  {cs.gear.caster && cs.maxMana > 0 && <><div><span>마법 명중</span><b>{sign(cs.spellHit)}</b></div><div><span>마법 피해</span><b>{cs.spell[0]}~{cs.spell[1]}</b></div><div><span>시전 속도</span><b>+{cs.gear.haste}%</b></div><div><span>주문 마나</span><b>{SPELL_COST}</b></div></>}
  <div><span>회피</span><b>{cs.dodge}</b></div>
  <div><span>치명타</span><b>{`${(21 - cs.critFrom) * 5}%`}</b></div>
  {cs.gear.skills.length > 0 && <div className="characterCombatSkills"><span>고유 능력</span><b>{cs.gear.skills.map(k => `${k.name}(${SKILLS[k.id].label})`).join(' · ')}</b></div>}
</div>; })()}</div></div>}
 {tabs.length>0&&<><div className="characterTabs">{tabs.map(([key,label])=><button key={key} type="button" className={selected===key?'active':''} onClick={()=>setActive(key)}>{label}{fresh.includes(key)&&<i className="newDot" role="img" aria-label="새 변화"/>}</button>)}</div><div className="characterTabBody">
 {selected==='stats'&&<div className="characterStatGrid">{c.fields.filter(f=>f.visible&&!(f.id==='mana'&&(maxManaOf(game,session)>0||manaless(game)))).map(f=>{const value=session.characterValues?.[f.id] ?? f.initial;return <div className="characterStat" key={f.id}><small>{statDisplayName(f)}</small><strong>{statDisplayValue(f,String(value))}{f.kind==='gauge'?` / ${f.max || 100}`:''}</strong>{f.kind==='gauge'&&<div className="characterStatTrack"><i style={{width:`${Math.max(0,Math.min(100,Number(value)/Math.max(1,f.max || 100)*100))}%`}}/></div>}</div>;})}{c.fields.every(f=>!f.visible)&&<p>표시할 능력치가 없습니다.</p>}</div>}
 {selected==='inventory'&&<><div className="gearSlots">{(['weapon','armor','accessory'] as const).map(k=>{const n=session.equipped?.[k];const it=n?infoOf(n,session.itemInfo):undefined;return <button type="button" key={k} className={`gearSlot${it?` grade${it.grade}`:''}${n&&picked&&n===pickedItem&&inv.indexOf(n)===picked.i?' picked':''}`} disabled={!n} onClick={()=>n&&pick(inv.indexOf(n))}><small>{KIND_LABELS[k]}</small><b>{n||'비어 있음'}</b>{it?.skill&&<em>{it.skill.name}</em>}</button>;})}</div><div className="characterItems">{(session.inventory || []).length?(session.inventory || []).map((item,i)=>{const it=infoOf(item,session.itemInfo);const on=isEquipped(item,i);const stack=healShareOf(item,it)>0;if(stack&&inv.indexOf(item)<i)return null;const count=stack?inv.filter(x=>x===item).length:1;return <button type="button" key={`${item}-${i}`} className={`itemChip grade${it.grade}${on?' equipped':''}${picked?.i===i&&item===pickedItem?' picked':''}`} onClick={()=>pick(i)}>{it.grade>0&&<em>{GRADE_LABELS[it.grade]}</em>}{item}{count>1&&<b className="itemCount">×{count}</b>}{on&&<Check size={11}/>}</button>;}):<p>인벤토리가 비어 있습니다.</p>}</div>{onSellJunk&&(()=>{const junk=junkOf(game,session);return junk.length>0&&<button type="button" className="btn sellJunk" disabled={locked} onClick={onSellJunk}>안 쓰는 장비 {junk.length}개 팔기 · +{junk.reduce((t,n)=>t+sellPrice(infoOf(n,session.itemInfo)),0)}골드</button>;})()}{pickedItem?<ItemCard name={pickedItem} session={session} on={isEquipped(pickedItem,picked!.i)} onUse={onUse} maxHp={maxHpOf(game,session)} onEquip={onEquip} onDiscard={onDiscard&&!(mainPrologue(game.wizardMain)?.startItems||[]).some(it=>it.name===pickedItem)?()=>{onDiscard(pickedItem,picked!.i);setPicked(null);}:undefined} onClose={()=>setPicked(null)}/>:(session.inventory||[]).length>0&&<small className="gearHint">아이템을 누르면 능력과 설명이 보입니다.</small>}</>}
 {selected==='status'&&<p className="characterEmptyStatus">적용된 상태 효과가 없습니다.</p>}
 {selected==='relationships'&&<div className="relationshipList">{(session.relationships||[]).length ? shownRelations(session).map(person=>{const image=(()=>{const portrait=(game.npcPortraits||[]).find(n=>n.name.trim()===person.name.trim());if(portrait?.image)return portrait.image;const row=(game.imageRows||[]).find(r=>r.name.trim()===person.name.trim());const col=(game.imageColumns||[]).find(x=>x.name.trim()==='기본');return (game.imageCells||[]).find(cell=>cell.rowId===row?.id&&cell.columnId===col?.id)?.image||npcImage(game,person.name);})();return <div key={person.id} className="relationshipPerson">{image && <div className="relationshipPhoto"><img src={image} alt={`${person.name} 인물 사진`}/></div>}<div className="relationshipDetails"><strong>{person.name}{npcLevel(session, person.name) && <em className="npcLevelTag">Lv.{npcLevel(session, person.name)}</em>}</strong><small>관계 · {person.relation}{(session.party || []).includes(person.name) && <em className="partyBadge">동료</em>}</small><span className={`attitude-${attitudeTier(person.affection).tone}`}>호감도 <b className={affectionClass(person.affection)}>{person.affection > 0 ? '+' : ''}{person.affection}</b> · {attitudeTier(person.affection).label}</span><div className="relationshipGauge"><i className={person.affection < 0 ? 'neg' : 'pos'} style={person.affection < 0 ? {right:'50%',width:`${Math.min(100,-person.affection)/2}%`} : {left:'50%',width:`${Math.min(100,person.affection)/2}%`}}/></div>{onInvite && ((session.party || []).includes(person.name) ? <div className="partyJoinedRow"><span className={`partyJoined${session.tempParty?.[person.name] ? ' temp' : ''}`}><Check size={13}/> {session.tempParty?.[person.name] ? '임시 동행' : '합류'}</span>{onTalk && <button type="button" className="partyTalkLink" onClick={() => onTalk(person.name)}><MessageCircle size={12}/> 대화</button>}<button type="button" className="partyLeaveLink" onClick={() => onLeave?.(person.name)}>헤어지기</button></div> : <button type="button" className={`partyButton${locked || inviteBlock(game, session, person.name) ? ' blocked' : ''}`} title={locked ? '이야기가 진행 중일 때는 권유할 수 없습니다' : inviteBlock(game, session, person.name) || '함께 다니자고 권유합니다'} disabled={locked || !!inviteBlock(game, session, person.name)} onClick={() => onInvite(person.name)}><Users size={12}/> 파티 권유</button>)}{onInvite && !(session.party || []).includes(person.name) && <small className="partyOdds">합류 기준: {joinNeedText(game, person.name)}</small>}</div></div>;}) : <p className="characterEmptyStatus">아직 만난 인물이 없습니다. 게임을 진행하며 NPC를 만나면 자동으로 등록됩니다.</p>}</div>}

 </div></>}
 </div>;
}
function PromptBuilder({game,update,busy,setBusy,error,setError,onMap}:{game:Game;update:(patch:Partial<Game>)=>void;busy:boolean;setBusy:(v:boolean)=>void;error:string;setError:(v:string)=>void;onMap:()=>void}) {
 const drafts=game.promptDrafts||{};
 const extras=game.customPromptSections||[];
 const removed=game.removedPromptSections||[];
 const sections=[...promptSections.filter(x=>!removed.includes(x.id)),...extras];
 // RPG is the only game type, so the wizard opens on genre selection.
 const stage=Math.max(1,game.wizardStage||0);
 const requestedStep=useRef('');
 const autoRequestedFor=useRef<string>('');
 const [adding,setAdding]=useState(false);
 const [newTitle,setNewTitle]=useState('');
 const [newGuide,setNewGuide]=useState('');
 const [customWorld,setCustomWorld]=useState('');
 const [worldOptions,setWorldOptions]=useState<string[]>([]);
 const [worldBusy,setWorldBusy]=useState(false);
 const [optionalId,setOptionalId]=useState('');
 const [bulkOpen,setBulkOpen]=useState(false);
 const [bulkText,setBulkText]=useState('');
 const [bulkError,setBulkError]=useState('');
 const [compressing,setCompressing]=useState(false);
 const bulkSections=parseBulkRules(bulkText);
 const applyBulkRules=()=>{
  setBulkError('');
  
  if(!bulkSections.length){setBulkError('대괄호로 감싼 규칙 제목을 찾지 못했습니다. 예: [역할과 기본 원칙]');return;}
  const requiredNames=promptSections.filter(section=>section.required).map(section=>section.promptTitle);
  const missing=requiredNames.filter(name=>!bulkSections.some(section=>section.title===name));
  if(missing.length){setBulkError(`기본 규칙 5개가 모두 필요합니다. 누락: ${missing.join(', ')}`);return;}
  const normalized=bulkSections.map(section=>`# [${section.title}]\n\n${section.content}`).join('\n\n');
  
  if((game.prompt?.trim()||Object.values(drafts).some(d=>draftText(d).trim()))&&!window.confirm('현재 작성한 규칙을 일괄 입력한 규칙으로 교체할까요? 기존 규칙은 덮어씁니다.'))return;
  const nextDrafts:PromptDrafts={};
  for(const section of promptSections){
   const match=bulkSections.find(item=>item.title===section.promptTitle);
   if(match)nextDrafts[section.id]={options:[],selected:3,custom:match.content,enabled:true};
  }
  const nextExtras:CustomPromptSection[]=bulkSections.filter(item=>!(requiredNames as readonly string[]).includes(item.title)).map(item=>({id:'custom-'+makeId(),name:item.title,guide:''}));
  bulkSections.filter(item=>!(requiredNames as readonly string[]).includes(item.title)).forEach((item,i)=>{
   nextDrafts[nextExtras[i].id]={options:[],selected:3,custom:item.content,enabled:true};
  });
  update({promptDrafts:nextDrafts,customPromptSections:nextExtras,removedPromptSections:[],prompt:buildDraftPrompt(nextDrafts,nextExtras,[]),compressedPrompt:undefined,wizardBasePrompt:undefined,wizardStage:3});
  setBulkOpen(false);setBulkText('');setBulkError('');
 };

 const setStage=(n:number)=>{if(n<2 && stage>=2)return;update({wizardStage:n});};
 const setDraft=(id:string,patch:Partial<PromptDraft>)=>{
  const base=drafts[id]||{options:[],selected:-1,custom:'',enabled:true};
  const next={...drafts,[id]:{...base,...patch}};
  const full=withExtras(game.wizardBasePrompt,next,extras);
  update({promptDrafts:next,prompt:full||buildDraftPrompt(next,extras,removed),compressedPrompt:full});
 };
 const compressFinal=async()=>{
  if(compressing||busy)return;
  const original=buildDraftPrompt(drafts,extras,removed);
  if(!promptSections.filter(x=>x.required).every(x=>!!draftText(drafts[x.id]).trim())){setError('기본 규칙 5개를 먼저 선택해 주세요.');return;}
  setCompressing(true);setError('');
  try{
   const response=await fetch('/api/prompt/compress',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sections:[...promptSections.filter(x=>!removed.includes(x.id)),...extras].map(x=>({title:'promptTitle' in x?x.promptTitle:x.name,text:draftText(drafts[x.id])})).filter(x=>x.text),genre:game.wizardWorld||game.wizardType,originalLength:original.length})});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw Error(data.error||'최종 압축에 실패했습니다.');
   if(typeof data.prompt!=='string'||!data.prompt.trim())throw Error('압축된 프롬프트가 비어 있습니다.');
   if(data.prompt.length>PROMPT_LIMIT)throw Error('최종 프롬프트가 7,000자를 초과했습니다.');
   update({compressedPrompt:data.prompt,prompt:data.prompt});
  }catch(e){setError(e instanceof Error?e.message:'최종 압축에 실패했습니다.');}
  finally{setCompressing(false);}
 };
 const [dirStep,setDirStep]=useState(0);
 // 판타지만 남았으므로 장르 선택 없이 정통 판타지로 바로 방향 정하기 단계에 들어갑니다.
 useEffect(()=>{
  if(stage!==1)return;
  const w='정통 판타지';
  const nextRemoved=[...new Set([...removed,...promptSections.filter(s=>!s.required).map(s=>s.id)])];
  setDirStep(0);
  update({...(w!==game.wizardWorld?{wizardMain:'',wizardStart:''}:{}),wizardType:'rpg',wizardWorld:w,...genrePresetPatch(game,w),wizardStage:2,removedPromptSections:nextRemoved,prompt:buildDraftPrompt(drafts,extras,nextRemoved)});
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[stage]);
 const [directionOptions,setDirectionOptions]=useState<DirectionOptions|null>(null);
 useEffect(()=>{
  if(stage<2||!game.wizardWorld)return;
  let cancelled=false;setDirectionOptions(null);
  fetch('/api/prompt/options?genre='+encodeURIComponent(game.wizardWorld)).then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'방향 목록을 불러오지 못했습니다.');return d as DirectionOptions;}).then(d=>{if(!cancelled)setDirectionOptions(d);}).catch(e=>{if(!cancelled)setError(e instanceof Error?e.message:String(e));});
  return()=>{cancelled=true;};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[stage>=2,game.wizardWorld]);
 const shownMains=directionOptions?.mains||[];
 const chosenMain=directionOptions?.mains.find(m=>m.name===game.wizardMain);
 const directionDone=[!!game.wizardMain,!!game.wizardStart];
 const chooseMain=(main:DirectionOptions['mains'][number])=>{
  if(compressing)return;
  setError('');
  update({wizardMain:main.name,compressedPrompt:undefined});
  setDirStep(1);
 };
 const chooseStart=(name:string)=>{
  if(compressing)return;
  setError('');
  update({wizardStart:name,compressedPrompt:undefined});
  setDirStep(2);
 };
 const submitDirections=async()=>{
  if(busy||compressing)return;
  if(!game.wizardMain||!game.wizardStart){setError('이야기와 주인공 시작을 먼저 선택해 주세요.');return;}
  setCompressing(true);setError('');
  try{
   const response=await fetch('/api/prompt/build-final',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({gameName:game.name,gameDescription:game.description,genre:game.wizardWorld||game.wizardType,mainName:game.wizardMain,startName:game.wizardStart})});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw Error(data.error||'게임 설정 생성 실패');
   if(typeof data.prompt!=='string'||!data.prompt.trim())throw Error('AI가 게임 설정을 반환하지 않았습니다.');
   if(data.prompt.length>PROMPT_LIMIT)throw Error('게임 설정이 7,000자를 초과했습니다.');
   const full=withExtras(data.prompt,drafts,extras)!;
   update({wizardBasePrompt:data.prompt,compressedPrompt:full,prompt:full,wizardStage:3});
  }catch(e){setError(e instanceof Error?e.message:'게임 설정 생성 실패');}
  finally{setCompressing(false);}
 };
 const choiceCard=(key:string,checked:boolean,title:string,body:string,onPick:()=>void)=><div key={key} role="radio" aria-checked={checked} tabIndex={0} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onPick();}}} onClick={onPick} className={'wizardChoice wizardSelectable '+(checked?'selected':'')}><div className="wizardOptionSummary"><input type="radio" checked={checked} readOnly tabIndex={-1}/><div className="wizardOptionText"><strong>{title}</strong><span>{body}</span></div></div></div>;
 const directionStepTitles=['어떤 이야기로 시작할까요?','주인공은 누구로 시작할까요?'];
 const directionStepHelp=['고른 메인 사건이 게임의 중심 줄거리가 됩니다. 등장 세력과 NPC도 이 사건에 맞춰 정해집니다.','고른 신분으로 게임을 시작합니다. 신분에 따라 시작 소지품과 첫 장면이 달라집니다.'];
 const renderDirection=()=>{
  if(!directionOptions)return <p className="wizardHelp">선택지를 불러오는 중입니다...</p>;
  if(dirStep===0)return <><div className="wizardChoices">{shownMains.map(m=>choiceCard(m.name,game.wizardMain===m.name,m.name,m.hook,()=>chooseMain(m)))}</div></>;
  return <div className="wizardChoices">{(chosenMain?.starts||[]).map(s=>choiceCard(s.name,game.wizardStart===s.name,s.name,startStatLine(game,s.name)?`${s.summary}\n시작 능력치 · ${startStatLine(game,s.name)}`:s.summary,()=>chooseStart(s.name)))}</div>;
 };
 const required=promptSections.filter(x=>x.required);
 const requiredReady=required.every(x=>!!draftText(drafts[x.id]).trim());
 const worldChoices=['정통 판타지'];
 const selectedWorld=game.wizardWorld||'';
 const optional=extras;
 const activeOptional=optional.find(x=>x.id===optionalId)||optional[0];
 const combined=game.compressedPrompt||buildDraftPrompt(drafts,extras,removed);
 return <div className="wizardBuilder">
  {stage>=2&&<div className="bulkImportEntry"><div><strong>작성한 게임 규칙이 있나요?</strong><p>기본 규칙과 추가 규칙을 한 번에 붙여넣고 제목별로 자동 분류할 수 있어요.</p></div><button type="button" className="btn primary" onClick={()=>{setBulkOpen(v=>!v);setBulkError('');}}><Upload size={16}/>{bulkOpen?'일괄 입력 닫기':'전체 프롬프트 가져오기'}</button></div>}
  {stage>=2&&bulkOpen&&<div className="bulkImportPanel"><label htmlFor="bulkPromptText"><strong>전체 규칙 붙여넣기</strong></label><p>예: [역할과 기본 원칙], [세계관과 배경], [시작 소지품]. 원문 내용은 요약하지 않습니다.</p><textarea id="bulkPromptText" rows={12} value={bulkText} onChange={e=>{setBulkText(e.target.value);setBulkError('');}} placeholder={'[역할과 기본 원칙]\nGM 역할과 진행 규칙...\n\n[세계관과 배경]\n세계관...\n\n[플레이어와 시작 조건]\n시작 조건...\n\n[진행 방식과 정합성]\n진행 규칙...\n\n[시작 소지품]\n아이템 목록...'} /><div className="bulkImportSummary"><strong>분석 결과 · {bulkSections.length}개 항목</strong><span>{bulkText.length.toLocaleString()} / {PROMPT_LIMIT.toLocaleString()}자</span></div><div className="bulkImportTags">{bulkSections.map((section,i)=><span key={i} className={promptSections.some(p=>p.promptTitle===section.title)?'bulkBase':'bulkExtra'}>{section.title} · {promptSections.some(p=>p.promptTitle===section.title)?'기본':'추가'}</span>)}</div>{bulkError&&<p className="promptBuilderError" role="alert">{bulkError}</p>}<div className="bulkImportActions"><button type="button" className="btn" onClick={()=>setBulkOpen(false)}>취소</button><button type="button" className="btn primary" disabled={!bulkSections.length} onClick={applyBulkRules}>분석한 규칙 전체 적용</button></div><small>적용 시 기존 규칙은 확인 후 교체됩니다. 저장은 상단의 수동 저장 버튼으로 진행하세요.</small></div>}

  {stage===1&&<div className="wizardStep"><h3>1. 게임 장르를 선택하세요</h3><p>세계관은 정통 판타지로 고정됩니다. 다음 단계에서 이야기·주인공·목표 방향을 고릅니다.</p><div className="wizardChoiceList">{worldChoices.map((w,i)=><button type="button" key={w} className={'wizardWorldRow '+(selectedWorld===w?'chosen':'')} onClick={()=>update({...(w!==selectedWorld?{wizardMain:'',wizardStart:''}:{}),wizardType:'rpg',wizardWorld:w,...genrePresetPatch(game,w)})}><b>{i+1}</b><span>{w}</span><ChevronRight size={16}/></button>)}</div><button type="button" className="btn primary" disabled={!worldChoices.includes(selectedWorld)} onClick={()=>{setDirStep(0);update({wizardStage:2,removedPromptSections:[...new Set([...removed,...promptSections.filter(s=>!s.required).map(s=>s.id)])],prompt:buildDraftPrompt(drafts,extras,[...new Set([...removed,...promptSections.filter(s=>!s.required).map(s=>s.id)])])});}}>장르 확정하고 방향 정하기 <ChevronRight size={16}/></button></div>}
  {stage===2&&<div className="wizardStep rpgStepWizard">
    <div className="rpgStepTop"><strong>2. 게임 방향 정하기 · {dirStep+1} / 2</strong><span>{game.wizardWorld}</span></div>
    <div className="rpgStepProgress">{directionStepTitles.map((title,i)=><button key={title} type="button" title={title} className={i===dirStep?'active':directionDone[i]?'done':''} disabled={!directionDone.slice(0,i).every(Boolean)} onClick={()=>setDirStep(i)}>{i+1}</button>)}</div>
    <div className="wizardRequired"><div className="wizardRequiredLabel"><span>{dirStep+1} / 2</span><strong>{directionStepTitles[dirStep]}</strong>{directionDone[dirStep]&&<small>선택 완료 ✓</small>}</div>
    <p className="wizardHelp">{directionStepHelp[dirStep]}</p>
    {renderDirection()}
    </div>
    <div className="rpgStepNavigation"><button className="btn" type="button" disabled={dirStep===0||compressing} onClick={()=>setDirStep(i=>Math.max(0,i-1))}><ArrowLeft size={15}/> 이전</button>{dirStep<1?<button className="btn primary" type="button" disabled={!directionDone[dirStep]} onClick={()=>setDirStep(i=>i+1)}>다음 <ChevronRight size={15}/></button>:<button className="btn primary" type="button" disabled={compressing||!game.wizardMain||!game.wizardStart} onClick={()=>void submitDirections()}>{compressing?'게임 설정을 만들고 검토하는 중...':'방향 선택 완료 · 게임 설정 만들기'} <ChevronRight size={15}/></button>}</div>
    <p className="wizardHelp">선택을 마치면 고른 방향으로 세계·NPC·사건이 채워지고, AI가 앞뒤가 맞는지 검토합니다.</p>
  </div>}
  {stage===3&&<div className="wizardStep"><h3>3. 최종 프롬프트 확인 및 선택적 보완</h3>{game.wizardBasePrompt?<div className="tip"><strong>{combined.length.toLocaleString()}자 · 최대 7,000자</strong><p>고른 방향({game.wizardMain} · {game.wizardStart})으로 만든 게임 설정입니다. 오른쪽 미리보기에서 NPC·사건·목표를 확인하세요.</p></div>:<div className="tip"><strong>원본 {combined.length.toLocaleString()}자 · 최대 7,000자</strong><p>가져온 규칙을 AI로 하나의 게임 설정으로 통합·압축합니다.</p><button type="button" className="btn primary" disabled={compressing||busy||!requiredReady||!!game.compressedPrompt} onClick={()=>void compressFinal()}><Sparkles size={16}/>{compressing?'전체 규칙 압축 중...':game.compressedPrompt?'통합·압축 완료':'AI로 최종 규칙 통합·압축 (최대 7,000자)'}</button>{game.compressedPrompt&&<p>최종 압축본 {game.compressedPrompt.length.toLocaleString()}자 · 오른쪽 미리보기에 적용됨</p>}</div>}<p>완성된 최종 규칙으로 게임을 시작할 수 있습니다. 필요하면 아래 예시를 참고해 원하는 규칙을 직접 추가하세요. 예시는 자동 적용되지 않습니다.</p><div className="tip">추가 규칙 예시: NPC와 관계(호감도·신뢰도), 세력과 조직(평판·외교), 전투와 대결(승패·부상), 시간과 일정(하루 행동·기한), 경제와 거래(자금·가격), 생존과 자원(식량·피로), 실패·패배·종료 조건(사망·퇴학·파산). 게임 장르에 맞게 제목과 내용을 자유롭게 작성하세요.</div>{optional.map(s=><div key={s.id} className="wizardOptionalEditor"><div className="wizardRowHeader"><strong>{s.name}</strong><button type="button" className="btn" onClick={()=>{const next=extras.filter(x=>x.id!==s.id);const nextDrafts={...drafts};delete nextDrafts[s.id];const full=withExtras(game.wizardBasePrompt,nextDrafts,next);update({customPromptSections:next,promptDrafts:nextDrafts,prompt:full||buildDraftPrompt(nextDrafts,next,removed),compressedPrompt:full});}}><Trash2 size={15}/> 삭제</button></div><textarea rows={4} value={draftText(drafts[s.id])} onChange={e=>setDraft(s.id,{selected:3,custom:e.target.value,enabled:true})} placeholder="게임에 추가할 규칙을 자유롭게 작성하세요."/></div>)}{!adding?<button type="button" className="btn" onClick={()=>setAdding(true)}><Plus size={16}/> 새 규칙 직접 추가</button>:<div className="wizardAdd"><input value={newTitle} onChange={e=>setNewTitle(e.target.value)} placeholder="규칙 제목"/><textarea value={newGuide} onChange={e=>setNewGuide(e.target.value)} rows={4} placeholder="추가할 규칙 내용을 직접 작성하세요."/><div className="wizardRowHeader"><button className="btn" type="button" onClick={()=>setAdding(false)}>취소</button><button className="btn primary" type="button" disabled={!newTitle.trim()||!newGuide.trim()} onClick={()=>{const id='custom-'+makeId();const next=[...extras,{id,name:newTitle.trim(),guide:''}];const nextDrafts={...drafts,[id]:{options:[],selected:3,custom:newGuide.trim(),enabled:true}};const full=withExtras(game.wizardBasePrompt,nextDrafts,next);update({customPromptSections:next,promptDrafts:nextDrafts,prompt:full||buildDraftPrompt(nextDrafts,next,removed),compressedPrompt:full});setNewTitle('');setNewGuide('');setAdding(false);}}>규칙 저장</button></div></div>}<button type="button" className="btn" onClick={()=>{setDirStep(0);setStage(2);}}><ArrowLeft size={15}/> 게임 방향 다시 선택</button><button type="button" className="btn primary" disabled={!game.compressedPrompt} onClick={()=>{const finalPrompt=game.compressedPrompt||combined;if(finalPrompt.length>PROMPT_LIMIT){setError('게임에 적용할 프롬프트가 7,000자를 초과했습니다. 먼저 AI 통합·압축을 실행해 주세요. 원본은 보존됩니다.');return;}onMap();}}>프롬프트 작성 완료 · 게임 설정으로 이동 <ChevronRight size={16}/></button></div>}
  
  {combined.length>PROMPT_LIMIT&&<div className="promptBuilderError">원본 {combined.length.toLocaleString()}자입니다. 실제 게임용 프롬프트는 최대 7,000자이므로 최종 통합·압축을 완료해야 합니다.</div>}
  {error&&<div className="promptBuilderError" role="alert">{error}</div>}
 </div>;
}
// move transition (from Stellive): white diamonds sweep in from the right, then shrink away from the bottom-right; jitter is index-hashed so renders stay stable
export default function Home() {
  // The play title screen is through (PlayIntro onDone); the final boss entrance waits for it.
  const [titleDone, setTitleDone] = useState(true);
  const [games, setGames] = useState<Game[]>([initial]);
  const [selected, setSelected] = useState('sample');
  const [view, setView] = useState<View>('library');
  // Public beta visitor (came through the tunnel): play only, own save, feedback button. See middleware.ts.
  const [publicBeta, setPublicBeta] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [turnsOutClosed, setTurnsOutClosed] = useState(false);
  // Dev only: ?turnsOut shows the turns-used-up popup to check its look without spending a beta account's turns.
  const [turnsOutPreview, setTurnsOutPreview] = useState(false);
  useEffect(() => { if (process.env.NODE_ENV !== 'production' && new URLSearchParams(window.location.search).has('turnsOut')) setTurnsOutPreview(true); }, []);
  // The game-clear popup: shown once the game ends, again on each return to a finished game. ?gameClear previews it (dev only).
  const [clearClosed, setClearClosed] = useState(false);
  useEffect(() => setClearClosed(false), [selected]);
  const [clearPreview, setClearPreview] = useState(false);
  useEffect(() => { if (process.env.NODE_ENV !== 'production' && new URLSearchParams(window.location.search).has('gameClear')) setClearPreview(true); }, []);
  const [betaTurns, setBetaTurns] = useState<{ left: number; total: number; full?: boolean; signedIn?: boolean} | null>(null);
  // A sign-in that came back with a problem (?login=…): shown on the sign-in card.
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState<Tab>('prompt');
  const [npcBusy,setNpcBusy]=useState('');
  const [npcError,setNpcError]=useState('');
  const [systemRecommendation, setSystemRecommendation] = useState<CharacterConfig | null>(null);
  const [equipmentSuggestions, setEquipmentSuggestions] = useState<string[]>([]);
  const [equipmentSuggestionBusy, setEquipmentSuggestionBusy] = useState(false);
  const [equipmentSuggestionError, setEquipmentSuggestionError] = useState('');
  const [systemBusy, setSystemBusy] = useState(false);
  const [systemError, setSystemError] = useState('');
  useEffect(()=>{if(tab==='settings' && game?.id) setSystemRecommendation(genreSystemSuggestions(game));},[tab, selected]);
  const [session, setSession] = useState<Session>(makeSession(initial));
  // The scene being written right now, shown on the log as it streams in.
  const [liveScene, setLiveScene] = useState('');
  // Only the newest stretch of a long play log is drawn; older entries load on request.
  const [logShown, setLogShown] = useState(LOG_PAGE);
  const [action, setAction] = useState('');
  const [draftSection,setDraftSection]=useState<string>('role');
  const [draftBusy,setDraftBusy]=useState(false);
  const [draftError,setDraftError]=useState('');
  const [registrationBusy,setRegistrationBusy]=useState(false);
  const [registrationError,setRegistrationError]=useState('');

  const [busy, setBusy] = useState(false);
  // New gear goes on by itself into an empty slot; otherwise it waits in the bag for the player to equip.
  // seenInv is the inventory last looked at; null right after a save is loaded or a game starts, so that isn't "new".
  const seenInv = useRef<string[] | null>(null);
  // Where the last transition left off. Only a real change of place plays one: the end of a talk or a fight doesn't,
  // and neither does entering play (empty map), which has its own title screen.
  const moved = useRef({ map: '', pin: '', place: '', kind: '', seq: 0 });
  const [infoSeen, setInfoSeen] = useState<Record<string, string> | null>(null);
  useEffect(() => { if (!infoSeen) setInfoSeen(infoMarks(session)); }, [infoSeen, session]);
  // Quests the player has seen in the quest window; a new one flashes "!" on its button until the window is opened.
  const [questsOpen, setQuestsOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [ask, setAsk] = useState<Ask | null>(null);
  const confirmBox = (o: Omit<Ask, 'done'>) => new Promise<boolean>(done => setAsk({ ...o, done }));
  const [questsSeen, setQuestsSeen] = useState<string[] | null>(null);
  useEffect(() => { if (!questsSeen || (questsOpen && questsOf(session).some(q => !questsSeen.includes(q)))) setQuestsSeen(questsOf(session)); }, [questsSeen, questsOpen, questsOf(session).join('\n')]);
  // A game with only its prologue so far reads it in the scene box first, like any new scene.
  const replaceSession = (s: Session) => { seenInv.current = null; setDiceRoll(null); setInfoSeen(null); setQuestsSeen(null); setReadDone(''); setSession(s); setFreshFrom(s.log.length === 1 && s.log[0].startsWith('프롤로그:') ? 0 : null); setVnPage(0); };
  useEffect(() => {
    const inv = session.inventory || [], before = seenInv.current;
    seenInv.current = inv;
    if (!before) return;
    // What came in since last time, copy by copy (a second sword of the same name is new too).
    const left = [...before];
    const gained = inv.filter(n => { const i = left.indexOf(n); if (i < 0) return true; left.splice(i, 1); return false; });
    // Every gain gets the get window the moment it comes in (user, 2026-11-20), the best one named and the rest counted;
    // it waits only behind the quest-clear window, which lists that turn's items itself.
    if (gained.length) { const best = gained.reduce((a, b) => infoOf(b, session.itemInfo).grade > infoOf(a, session.itemInfo).grade ? b : a); setItemBurst({ name: best, info: infoOf(best, session.itemInfo), more: gained.length - 1, key: Date.now() }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.inventory]);
  const [ready, setReady] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const [notice, setNotice] = useState('');
  const [newTag, setNewTag] = useState('');
  const [movingAsset, setMovingAsset] = useState<string | null>(null);
  const [editingMapId, setEditingMapId] = useState<string | null>(null);
  const [customMapPrompt,setCustomMapPrompt] = useState('');
  const [pinMode, setPinMode] = useState<'select' | 'relocate' | 'start' | 'place' | 'building' | 'exit'>('select');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const draggingPin = useRef<{mapId:string;pinId:string;startX:number;startY:number;moved:boolean}|null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  const talkRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = talkRef.current; if (el) el.scrollTop = el.scrollHeight; }, [session.log.length, busy]);

  useEffect(() => {
    let cancelled = false, beta = false;
    (async () => {
      try {
        // IndexedDB takes precedence. An existing localStorage project is migrated in memory,
        // then persisted to IndexedDB only when the user presses the manual Save button.
        const me = await fetch('/api/beta/me', { cache: 'no-store' }).then(r => r.json()).catch(() => null);
        beta = !!me?.public;
        if (me?.public && typeof me.pid === 'string') { setSessionOwner(me.pid); setPublicBeta(true); setBetaTurns({ left: me.turnsLeft, total: me.turnsTotal, full: me.full, signedIn: me.signedIn }); }
        const loginMsg = new URLSearchParams(location.search).get('login');
        if (loginMsg) { setLoginError(loginMsg); history.replaceState(null, '', location.pathname); }
        const stored = await readProjectRecord<Game[]>('games');
        let data: unknown = stored;
        const legacyMigration = !Array.isArray(stored);
        if (legacyMigration) {
          const raw = localStorage.getItem(storageKey) || localStorage.getItem(legacyKey);
          data = raw ? JSON.parse(raw) : [];
        }
        if (cancelled) return;
        if (Array.isArray(data) && data.length) {
          const hydrated = data.map((g: Game) => ({ ...g, profileDone: g.profileDone ?? true, promptDone: g.promptDone ?? !!(g.promptDrafts && Object.keys(g.promptDrafts).length), mapDone: g.mapDone ?? !!(g.maps?.length), settingsDone: g.settingsDone ?? !!g.registrationDescription, prompt: typeof g.prompt === 'string' ? refreshMainPrompt(g, g.prompt) : [g.world, g.rules, g.gm].filter(Boolean).join('\n\n'), compressedPrompt: refreshMainPrompt(g, g.compressedPrompt), wizardBasePrompt: refreshMainPrompt(g, g.wizardBasePrompt), assets: Array.isArray(g.assets) ? g.assets : [], imageRows: Array.isArray(g.imageRows) ? g.imageRows : (Array.isArray(g.assets) ? g.assets.map((a: Asset) => ({ id: a.id, name: a.name })) : []), imageColumns: Array.isArray(g.imageColumns) ? g.imageColumns : [{ id: 'default', name: '기본' }] , imageCells: Array.isArray(g.imageCells) ? g.imageCells : (Array.isArray(g.assets) ? g.assets.filter((a: Asset) => a.image).map((a: Asset) => ({ rowId: a.id, columnId: 'default', image: a.image })) : []), mapImage: g.mapImage || '', startMapId: g.startMapId, startPinId: g.startPinId, maps: Array.isArray(g.maps) ? g.maps : (g.mapImage ? [{ id: makeId(), name: '기존 맵', image: g.mapImage, pins: [] }] : []), registrationDescription: typeof g.registrationDescription === 'string' ? g.registrationDescription : '', genre: typeof g.genre === 'string' ? g.genre : 'RPG / 탐험', gameType: normalizeType(g), cooperation: COOPERATION.includes(g.cooperation || '') ? g.cooperation : '협동', progression: PROGRESSION.includes(g.progression || '') ? g.progression : '턴제', playTime: PLAY_TIMES.includes(g.playTime || '') ? g.playTime : '장기 캠페인', hashtags: Array.isArray(g.hashtags) ? g.hashtags.filter((x: unknown) => typeof x === 'string').slice(0, MAX_TAGS) : [], audience: typeof g.audience === 'string' ? g.audience : '전체 이용가', characterConfig: g.characterConfig ? {...normalizeCharacterConfig(g.characterConfig), sections:{...defaultCharacterConfig().sections,...(g.characterConfig.sections || {})}} : defaultCharacterConfig(), showHpBar: g.showHpBar !== false, showEquipment: g.showEquipment !== false, showDice: g.showDice !== false, startingEquipment: typeof g.startingEquipment === 'string' ? g.startingEquipment : '낡은 검, 가죽 갑옷, 회복 물약', playMode: g.playMode === 'multi' ? 'multi' as const : 'single' as const, minPlayers: Math.max(2, Math.min(6, Number(g.minPlayers) || 2)), maxPlayers: Math.max(2, Math.min(6, Number(g.maxPlayers) || 4)) }));
          const cleaned = hydrated.map((g: Game) => g.maps?.length ? { ...g, maps: withoutAutoPortals(g.maps) } : g).map((g: Game) => JSON.parse(renamePlaces(JSON.stringify(g))) as Game);
          // The public beta never holds a hidden game or the built-in sample, so nothing there can open or save it.
          const listed = me?.public ? cleaned.filter((g: Game) => !g.betaHidden && g.id !== initial.id) : cleaned;
          setGames(listed);
          setSavedSnapshot(legacyMigration ? '[]' : JSON.stringify(listed));
          if (legacyMigration) setNotice('기존 프로젝트를 불러왔습니다. 저장 버튼을 눌러 새 저장소로 이전하세요.');
        } else {
          // Nothing read: the beta lists nothing rather than the built-in sample (잊혀진 던전); the studio keeps it as a first game.
          if (beta) setGames([]);
          setSavedSnapshot('[]');
        }
      } catch (error) {
        if (!cancelled) {
          setNotice('프로젝트를 불러오지 못했습니다. 기존 브라우저 데이터를 삭제하지 마세요.');
          if (beta) setGames([]);
          setSavedSnapshot(null);
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);
  // Compared only when the games change: the project holds a 6MB cover GIF, and stringifying it on every render (each
  // combat step, every GM reply) stalled the page for tens of ms mid cut-in.
  const hasUnsavedChanges = useMemo(() => ready && savedSnapshot !== null && JSON.stringify(games) !== savedSnapshot, [ready, savedSnapshot, games]);
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasUnsavedChanges]);
  const [saving, setSaving] = useState(false);
  // Saved at once: the beta reads saves/games.json live, and the library has no Save button.
  function toggleBeta(g: Game) {
    const next = games.map(x => x.id === g.id ? { ...x, betaHidden: !x.betaHidden } : x);
    setGames(next);
    void writeProjectRecord('games', next).then(() => setSavedSnapshot(JSON.stringify(next))).catch(() => setNotice('베타 공개 설정을 저장하지 못했습니다.'));
  }
  async function saveGames() {
    if (saving || !ready) return;
    setSaving(true);
    try {
      // A transaction's completion, not merely its request success, confirms persistence.
      const snapshot = JSON.stringify(games);
      await writeProjectRecord('games', games);
      setSavedSnapshot(snapshot);
      setSaveStatus('saved');
      setNotice('게임 프로젝트를 저장했습니다 (saves 폴더 포함).');
    } catch (error) {
      setSaveStatus('error');
      setNotice(`저장 실패: ${error instanceof Error ? error.message : '브라우저 저장 공간을 확인해 주세요.'}`);
    } finally { setSaving(false); }
  }
  // A clear window naming a goal the log already finished (5th test: the first quest's window came back after a rewind, not
  // reproduced since): it goes to the bug list with where it came from and the action before it.
  function reportClearAgain(before: Session, quests: { name: string }[], from: string) {
    const again = quests.filter(q => before.log.some(l => l.startsWith(`시스템: 목표 완료 — ${q.name}`)));
    if (publicBeta && again.length) reportBug('questClear', new Error(`${from}: 이미 끝난 목표의 클리어 창 — ${again.map(q => q.name).join(', ')} | 직전 행동: ${before.log.filter(l => l.startsWith('플레이어: ')).at(-1) || '-'}`));
  }
  // Public beta: the page's own failures (script errors, a turn that broke on this side) go to the dashboard's bug list.
  function reportBug(where: string, err: unknown) {
    const message = err instanceof Error ? [err.message, ...(err.stack || '').split('\n').slice(1, 4)].join('\n') : String(err);
    void fetch('/api/beta/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ where, message: message.slice(0, 500) }) }).catch(() => {});
  }
  useEffect(() => {
    if (!publicBeta) return;
    const onError = (e: ErrorEvent) => reportBug('page', e.error || e.message);
    const onReject = (e: PromiseRejectionEvent) => reportBug('page', e.reason);
    window.addEventListener('error', onError); window.addEventListener('unhandledrejection', onReject);
    return () => { window.removeEventListener('error', onError); window.removeEventListener('unhandledrejection', onReject); };
  }, [publicBeta]);
  // Public beta: the turn count left is the server's; asked again whenever the log grows (a turn may have been spent).
  // A server on another build means this tab still runs the screen code from before a deploy (a tester played 12-01 on a
  // tab opened 11-27 and saw lines the new code no longer writes): it asks to reload, again after each turn until it is.
  const askingReload = useRef(false);
  useEffect(() => {
    if (!publicBeta || busy) return;
    void fetch('/api/beta/me?check', { cache: 'no-store' }).then(r => r.json()).then(async me => {
      setBetaTurns({ left: me.turnsLeft, total: me.turnsTotal, full: me.full, signedIn: me.signedIn }); if (me.turnsLeft === 0) setTurnsOutClosed(false);
      if (!me.build || me.build === process.env.BUILD_LABEL || askingReload.current) return;
      askingReload.current = true;
      if (await confirmBox({ icon: <RotateCcw size={30}/>, title: '새 버전이 나왔습니다', text: '새로고침하면 새 버전으로 이어서 플레이합니다. 지금까지의 진행은 저장되어 있습니다.', ok: '새로고침', tone: 'good' })) location.reload();
      askingReload.current = false;
    }).catch(() => {});
  }, [publicBeta, busy, session.log.length]);
  // Play sessions are saved separately from the manual project save, as before.
  useEffect(() => {
    if (!ready || view !== 'play' || !session.gameId || (publicBeta && !betaTurns?.signedIn)) return; // visitors save once signed in
    void writeProjectRecord(sessionKey(session.gameId), session).catch(() => {
      setNotice('플레이 기록 저장에 실패했습니다. 브라우저 저장 공간을 확인해 주세요.');
    });
  }, [session, ready, view]);
  const [sideTab, setSideTab] = useState<'log' | 'info'>('log');
  // Phones show one of 현재 진행 / 진행 기록 / 정보창 at a time (user 2026-11-23); on PC every part stays on screen.
  const [phonePlay, setPhonePlay] = useState(true);
  // Story entries from this log item on glow until clicked, so the new scene gets read.
  const [freshFrom, setFreshFrom] = useState<number | null>(null);
  // A new scene is read first in a visual-novel box over the stage (docs/ref/진행기록 예시.jpg), a paragraph at a time with ▽;
  // once read it joins the progress log marked NEW. Talks and fights keep their own windows.
  // Only the player turns the page: while the scene is still being written the box stays on the paragraph being read (it
  // used to jump to whichever paragraph had just arrived), and ▽ waits when the next one hasn't been written yet.
  const [vnPage, setVnPage] = useState(0);
  const [readDone, setReadDone] = useState('');
  // The scene's 【place】 heading is dropped: the box shows only the text (user: no place name over it).
  const toPages = (text: string) => storyText(text).replace(/^【[^】]+】\s*/, '').split(/\n+/).map(t => t.trim()).filter(Boolean).map(t => ({ text: t }));
  const readPages = freshFrom === null || session.mode ? [] : groupLog(session.log).slice(freshFrom).flatMap(it => it.kind === 'entry' && /^(GM|이벤트|프롤로그):/.test(it.entry) ? toPages(it.entry.replace(/^(GM|이벤트|프롤로그):\s*/, '')) : []);
  // Keyed on the story pages, not the log length: a system line (무시하기, an item used) reopened the last page.
  const readKey = freshFrom === null ? '' : `${freshFrom}:${readPages.length}:${readPages.at(-1)?.text.length ?? 0}`;
  const reading = !busy && !session.mode && !!readKey && readPages.length > 0 && readDone !== readKey;
  // The player went to this person (turn.ts talkPurpose.sought): once the scene is read and they are met, the talk opens (G68).
  const sought = session.talkPurpose?.sought ? session.talkPurpose.npc : '';
  useEffect(() => {
    if (view !== 'play' || busy || reading || !sought || session.mode || session.threat || session.pendingCheck) return;
    if (!(session.sceneNpcs || []).includes(sought) || (session.handledNpcs || []).includes(sought) || !(session.metNpcs || []).includes(sought)) return;
    void startTalk(sought);
  }, [view, busy, reading, sought, session.mode, session.threat, session.pendingCheck, session.sceneNpcs, session.handledNpcs, session.metNpcs]); // eslint-disable-line react-hooks/exhaustive-deps
  const streaming = busy && !session.mode && !!liveScene.trim();
  // The ending scene waits behind GAME CLEAR until its 엔딩 보기 (user 2026-12-03: 엔딩 보기를 누르면 엔딩이 나와야지).
  const endingWaits = (session.bossDown || session.goalCompleted) && !clearClosed;
  const vnPages = endingWaits ? [] : reading ? readPages : streaming ? toPages(liveScene) : [];
  const vnAt = Math.min(vnPage, Math.max(0, vnPages.length - 1));
  const finishReading = () => setReadDone(readKey);
  const nextPage = () => { if (vnAt + 1 < vnPages.length) setVnPage(vnAt + 1); else if (reading) finishReading(); };
  // The fight plays out in the log, so a fight brings the log forward.
  useEffect(() => { if (session.mode === 'combat') setSideTab('log'); }, [session.mode]);
  useEffect(() => { chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' }); }, [session.log, sideTab, phonePlay, !!liveScene, readDone]);
  useEffect(() => { if (!busy) setLiveScene(''); }, [busy]);
  useEffect(() => { if (notice) { const t = setTimeout(() => setNotice(''), 2500); return () => clearTimeout(t); } }, [notice]);

  const game = games.find(g => g.id === selected) ?? games[0] ?? initial;
  // The quest window lists the other open quests; the current goal shows on its own and is left out.
  const shownGoal = currentGoalOf(session), sideQuests = questsOf(session).filter(q => q !== shownGoal);
  const questNew = !!questsSeen && sideQuests.some(q => !questsSeen.includes(q));
  // The VS cut-in's pictures are fetched and decoded once a fight is possible (a threat, or a newcomer on stage). Fetched
  // when the cut-in mounted, a 2.4MB PNG decoded mid-way through the 1.75s animation and it stuttered.
  // shortcut: a fight typed out with no threat or newcomer first still loads on the spot; preload the foe named in the action if it shows.
  const cutInArt = useRef<HTMLImageElement[]>([]);
  const nextFoe = session.threat?.npc || (session.sceneNpcs || []).find(n => !(session.handledNpcs || []).includes(n) && !(session.party || []).includes(n)) || '';
  useEffect(() => {
    if (view !== 'play') return;
    const genre = defaultMapGenre(game);
    cutInArt.current = [playerPortraitSrc(game), nextFoe ? foeImage(genre, nextFoe) || npcImage(game, nextFoe) : '']
      .filter((src): src is string => !!src).map(src => { const img = new Image(); img.src = src; void img.decode().catch(() => {}); return img; });
  }, [view, nextFoe]); // eslint-disable-line react-hooks/exhaustive-deps
  // Auto battle: once the GM has sized up the foe, exchanges play out on a timer until someone falls.
  useEffect(() => {
    const c = session.combat;
    if (view !== 'play' || session.mode !== 'combat' || !c || c.result || busy) return;
    const timer = setTimeout(() => setSession(s => {
      if (s.mode !== 'combat' || !s.combat || s.combat.result) return s;
      // If the GM never answered, fight an average foe rather than stall.
      if (s.combat.round < 1) { const combat = startCombat(s.combat, s.npcCombat?.[s.combat.npc] || null, game);return { ...s, combat, log: [...s.log, battleIntro(combat, s.hp, maxHpOf(game, s))] }; }
      return autoBattleStep(game, s);
    }), c.round < 1 ? 1700 : c.last?.finisher ? 2600 : 1150);
    return () => clearTimeout(timer);
  }, [view, session.mode, session.combat, busy, game]);
  const update = (patch: Partial<Game>) => setGames(old => old.map(g => g.id === game.id ? { ...g, ...patch } : g));
  // Auto-load defaults once when a new game's map editor is first opened.
  useEffect(() => {
    if (!ready || view !== 'edit' || tab !== 'map' || !game.id || game.id === 'sample' || (game.maps||[]).length) return;
    const genre=defaultMapGenre(game);
    const presets=presetMaps(genre);
    setGames(old=>old.map(item=>item.id===game.id && !(item.maps||[]).length ? {...item,maps:presets,startMapId:presets[0].id,startPinId:presets[0].pins[0]?.id} : item));
    setEditingMapId(presets[0].id);
  }, [ready,view,tab,game.id,game.maps?.length,game.wizardWorld]);

  // Upgrade older built-in maps that were shipped without place markers.
  useEffect(() => {
    if (!ready || view !== 'edit' || tab !== 'map' || !game.id || !(game.maps||[]).length) return;
    const existing=game.maps||[];
    const updated=existing.map(m=>{
      const match=/^\/api\/default-map\/(fantasy)\/([0-3])$/.exec(m.image);
      if (!match || m.pins.length) return m;
      const sample=rawPresetMaps(match[1])[Number(match[2])];
      return {...m,pins:sample.pins.map(p=>({...p,id:`${m.id}-${p.id}`}))};
    });
    if (updated.every((m,i)=>m===existing[i])) return;
    const startMap=updated.find(m=>m.id===game.startMapId) || updated[0];
    setGames(old=>old.map(item=>item.id===game.id ? {...item,maps:updated,startMapId:item.startMapId||startMap.id,startPinId:item.startPinId||startMap.pins[0]?.id} : item));
  }, [ready,view,tab,game.id,game.maps]);

  async function generateRegistration(target:Game){
    if(registrationBusy)return;
    const prompt=String(target.prompt||'').trim();
    if(!prompt){setRegistrationError('먼저 게임 프롬프트를 완성해 주세요.');return;}
    setRegistrationBusy(true);setRegistrationError('');
    try{
      const response=await fetch('/api/registration/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:target.name,description:target.description,prompt:prompt.slice(0,PROMPT_LIMIT),gameType:target.wizardType||target.gameType,world:target.wizardWorld||''})});
      const result=await response.json();
      if(!response.ok)throw Error(result.error||'등록 소개 생성에 실패했습니다.');
      setGames(old=>old.map(g=>g.id===target.id?{...g,registrationDescription:result.description,hashtags:result.hashtags}:g));
    }catch(e){setRegistrationError(e instanceof Error?e.message:'등록 소개 생성 오류');}
    finally{setRegistrationBusy(false);}
  }

  function create() {
    const g: Game = { ...initial, characterConfig:{...minimalCharacterConfig(),sections:{character:true,stats:true,equipment:true,inventory:true,status:true,relationships:true}}, showHpBar:true, showEquipment:true, showDice:true, startingEquipment:'', promptDrafts:{},customPromptSections:[],removedPromptSections:[], assets: [], imageRows: [], imageColumns: [{ id: makeId(), name: '기본' }], imageCells: [], mapImage: '', maps: [], id: makeId(), name: '', description: '', created: Date.now(), cover: '' };
    setGames(old => [...old, g]); setSelected(g.id); setTab('prompt'); setView('edit');
  }
  async function start(g: Game) {
    setSelected(g.id);
    setLogShown(LOG_PAGE);
    try {
      const savedInDb = await readProjectRecord<Session>(sessionKey(g.id));
      const raw = savedInDb ? JSON.stringify(savedInDb) : localStorage.getItem('crpg-session-' + g.id);
      if (raw) {
        const saved = JSON.parse(renamePlaces(raw)) as Session;
        // Lines read before 당신 was the only name for the hero on screen (asYou).
        if (Array.isArray(saved.log)) saved.log = saved.log.map(l => typeof l === 'string' && /^(GM|세상|대화-NPC|전투):/.test(l) ? asYou(l) : l);
        if (saved.gameId === g.id && Array.isArray(saved.log)) {
          const maps = g.maps || [];
          const savedMap = maps.find(m => m.id === saved.mapId);
          const savedPin = savedMap?.pins.find(p => p.id === saved.pinId);
          const fallback = getStartingLocation(g);
          // 이전 플레이 기록에 위치가 없거나 해당 핀이 삭제되었으면 시작 지점으로 복구합니다.
          const location = savedMap && savedPin
            ? { mapId: savedMap.id, pinId: savedPin.id } : fallback;
          replaceSession(withRealm(withStoryItems(g, { ...saved, ...location, ...(saved.dead ? { dead: undefined, hp: 1, mode: undefined, combat: null, log: [...saved.log, '시스템: 쓰러졌던 당신이 다시 눈을 뜹니다 (HP 1)'] } : {}), metNpcs: saved.metNpcs || (saved.relationships || []).map(r => r.name), pendingCheck: saved.pendingCheck || null, lastCheck: saved.lastCheck || null,
            characterValues: saved.characterValues || startValues(g), characterEquipment: saved.characterEquipment || {}, characterGold: typeof saved.characterGold === "number" ? saved.characterGold : (g.characterConfig || defaultCharacterConfig()).initialGold,
            inventory: Array.isArray(saved.inventory) ? saved.inventory : combinedStartingItems(g.prompt || '', g.startingEquipment || ''),
            flags: Array.isArray(saved.flags) ? saved.flags : [],
            triggeredEvents: Array.isArray(saved.triggeredEvents) ? saved.triggeredEvents : [],
            relationships: Array.isArray(saved.relationships) ? saved.relationships : [],
            currentGoal: typeof saved.currentGoal === 'string' ? saved.currentGoal : '', quests: Array.isArray(saved.quests) ? saved.quests.filter((x: unknown): x is string => typeof x === 'string').slice(0, MAX_QUESTS) : undefined, goalCompleted:saved.goalCompleted === true,
            suggestedActions: Array.isArray(saved.suggestedActions) && saved.suggestedActions.some((x: unknown) => typeof x === 'string' && x.trim()) ? saved.suggestedActions.filter((x: unknown) => typeof x === 'string' && x.trim()).slice(0, 4) : [],
            activeImageKey: typeof saved.activeImageKey === 'string' ? saved.activeImageKey : undefined, travel: undefined,
            sceneNpcs: Array.isArray(saved.sceneNpcs) ? saved.sceneNpcs.filter((x: unknown): x is string => typeof x === 'string').slice(0, 3) : [],
            x: Number.isFinite(saved.x) ? Math.max(0, Math.min(g.size - 1, saved.x)) : Math.floor(g.size / 2),
            y: Number.isFinite(saved.y) ? Math.max(0, Math.min(g.size - 1, saved.y)) : Math.floor(g.size / 2)
          })));
        } else replaceSession(makeSession(g));
      } else replaceSession(makeSession(g));
    } catch { replaceSession(makeSession(g)); }
    moved.current = { map: '', pin: '', place: '', kind: '', seq: moved.current.seq };
    setView('play');
  }
  async function newGame() {
    if (busy) return;
    if (!await confirmBox({ icon: <RotateCcw size={30}/>, title: '처음부터 새로 시작할까요?', text: '지금까지의 플레이 기록이 지워집니다. 게임 제작 설정과 맵은 그대로 남습니다.', ok: '새로 시작', tone: 'danger' })) return;
    setAction('');
    directorOwed.current = false; npcMemoryQueue.current = {};
    replaceSession(makeSession(game));
    if (chatRef.current) chatRef.current.scrollTop = 0;
  }
  function remove(g: Game) {
    if (!confirm(`'${g.name}' 게임을 삭제할까요?`)) return;
    const remaining = games.filter(item => item.id !== g.id);
    if (!remaining.length) {
      const fresh: Game = { ...initial, id: makeId(), created: Date.now(), playMode: 'single', minPlayers: 2, maxPlayers: 4, maps: [] };
      setGames([fresh]); setSelected(fresh.id);
    } else { setGames(remaining); if (selected === g.id) setSelected(remaining[0].id); }
    void deleteProjectRecord(sessionKey(g.id)).catch(() => {});
    localStorage.removeItem('crpg-session-' + g.id);
  }
  function move(x: number, y: number) {
    setSession(s => {
      if (Math.abs(x - s.x) + Math.abs(y - s.y) !== 1) return { ...s, log: [...s.log, '시스템: 상하좌우 인접 칸으로만 이동할 수 있습니다.'] };
      return { ...s, x, y, log: [...s.log, `시스템: (${x + 1}, ${y + 1}) 칸으로 이동했습니다.`] };
    });
  }
  // The stat behind a check and its modifier: shown before the roll and used by it.
  function checkBonus(check: { ability: string; label: string }) {
    const cfg = game.characterConfig || defaultCharacterConfig();
    const field = cfg.fields.find(f => f.id.toLowerCase() === check.ability.toLowerCase());
    const raw = Number(session.characterValues?.[field?.id || check.ability] ?? field?.initial ?? 10);
    const score = Number.isFinite(raw) ? raw : 10;
    return { statName: field ? statDisplayName(field) : check.label, score, modifier: Math.floor((score - 10) / 2) };
  }
  // The roll happens on screen: the dialog shows the target and the modifiers, the die tumbles for a moment, then
  // lands with the verdict; the story moves on only when the player confirms.
  function roll() {
    const check = session.pendingCheck;
    if (!check || busy || diceRoll) return;
    const die = 1 + Math.floor(Math.random() * 20);
    const { statName, score, modifier } = checkBonus(check);
    const total = die + modifier;
    const success = die === 20 || (die !== 1 && total >= check.dc);
    const result: DiceResult = { person: check.person, ability: check.ability, label: check.label, dc: check.dc, weight: check.weight, die, modifier, total, success, critical: die === 20 ? '대성공' : die === 1 ? '대실패' : '', onSuccess: check.success, onFailure: check.failure };
    setDiceRoll({ result, statName, score, face: 1 + Math.floor(Math.random() * 20), done: false });
    const started = Date.now();
    const tick = setInterval(() => {
      if (Date.now() - started >= DICE_ROLL_MS) { clearInterval(tick); setDiceRoll(r => r && { ...r, face: die, done: true }); return; }
      setDiceRoll(r => r && { ...r, face: 1 + Math.floor(Math.random() * 20) });
    }, 70);
  }
  // Backing off: no roll, no result; the player is back at the choices they had before trying.
  async function skipCheck() {
    const check = session.pendingCheck;
    if (!check || busy || diceRoll) return;
    const back: Session = { ...session, pendingCheck: null, suggestedActions: check.back || [], log: [...session.log, `시스템: ${check.label} 판정을 하지 않고 물러났습니다.`] };
    setSession(back);
    await drawChoicesIfStuck(back, check.action);
  }
  async function confirmRoll() {
    const check = session.pendingCheck, result = diceRoll?.result;
    if (!check || !result || !diceRoll?.done || busy) return;
    setDiceRoll(null);
    const { die, modifier, total, success } = result;
    const field = (game.characterConfig || defaultCharacterConfig()).fields.find(f => f.id.toLowerCase() === check.ability.toLowerCase());
    const verdict = result.critical || (success ? '성공' : '실패');
    // A check trains the ability it tested, a bit more when it succeeds.
    const trained = train(session, [field?.id], success ? 3 : 2);
    // What the roll changes later: its outcome comes back in two or three scenes, or a win readies the final boss fight.
    const outcome = `${check.label} ${verdict}${(success ? check.success : check.failure) ? ` — ${success ? check.success : check.failure}` : ''}`;
    const later = check.impact === 'later' ? { echoes: [...(trained.echoes || []), { text: outcome, at: playerActs(trained) }].slice(-4) } : {};
    const boss = check.impact === 'boss' && success ? { bossEdge: (trained.bossEdge || 0) + 1 } : {};
    const next: Session = { ...trained, ...later, ...boss, pendingCheck: null, lastCheck: { ...result, impact: check.impact }, roll: die,
      suggestedActions: [], log: [...session.log, `주사위: ${check.label} — D20(${die}) ${modifier >= 0 ? '+' : '-'} ${Math.abs(modifier)} = ${total} / DC ${check.dc} → ${verdict}${(success ? check.success : check.failure) ? ` — ${success ? check.success : check.failure}` : ''}`] };
    setSession(next);
    await requestGM(check.action, next, undefined, true, result);
  }
  // Once enough entries pile up past the summary, the older ones are folded into long-term memory in the background.
  // Busy marks hold the playthrough (runId) whose job is running: a job left over from before 새로 하기 neither blocks the new
  // game's own jobs nor clears their mark when it ends (its results are dropped by the runId checks).
  const memoryBusy = useRef<string | false>(false);
  const directorBusy = useRef<string | false>(false);
  // A turn the director had to read came while it was busy: the next turn is read in its place.
  const directorOwed = useRef(false);
  const latestSession = useRef(session);
  // The session a typed action or line left from, so the writer's refusal ([안 됨]) puts its choices back.
  const typedFrom = useRef<Session | null>(null);
  // The scene a typed action's [이동]/[전투] leads to is the same action's turn (5th test: a typed move cost 2 turns).
  const chained = useRef(false);
  latestSession.current = session;
  const npcMemoryQueue = useRef<Record<string, Promise<void>>>({});
  // The scene stage swaps to the travel map while this is open; picking a destination swaps it back.
  const [mapOpen, setMapOpen] = useState(false);
  const [mapWhole, setMapWhole] = useState(false);
  const [repBurst, setRepBurst] = useState<{ delta: number; total: number; key: number } | null>(null);
  const [awakenBurst, setAwakenBurst] = useState<{ level: number; key: number } | null>(null);
  useEffect(() => { if (awakenBurst) { const t = setTimeout(() => setAwakenBurst(null), 4200); return () => clearTimeout(t); } }, [awakenBurst]);
  const [levelBurst, setLevelBurst] = useState<{ level: number; key: number } | null>(null);
  // The stat point count the player chose to place later; the panel comes back as a chip, or when new points arrive.
  // Affection changes pop up pink in the middle, like the other rewards (user: not a corner toast). Lines come from turn.ts
  // affectionNotes: "이름 호감도 +2 (우호)".
  const [affBurst, setAffBurst] = useState<{ lines: string[]; key: number } | null>(null);
  // Reward pop-ups wait until the new scene has been read (user: the result and its scene first, then the fanfare).
  // Gear the last beaten enemy was carrying; the GM names it in the next reply and its grade is fixed here.
  const [itemBurst, setItemBurst] = useState<{ name: string; info: ItemInfo; more: number; key: number } | null>(null);
  // The quest-clear window: what was finished this turn and everything it paid out.
  const [questClear, setQuestClear] = useState<QuestClear | null>(null);
  // The writer stepped out of the story for a player in crisis (Howard Lee 2026-12-05): the game stops until they choose to go on.
  const [care, setCare] = useState(false);
  useEffect(() => { if (process.env.NODE_ENV !== 'production' && new URLSearchParams(window.location.search).has('care')) setCare(true); }, []);
  // Every pop-up shows the moment its condition is met, not after the scene is read (user 2026-11-23). One at a time in the
  // same spot (user saw level-up and gear overlap): level, then gear, then reputation, then affection; each timer starts when it
  // shows, and while another waits behind it, it moves on quickly. All wait while the quest-clear window is up; it already lists
  // that turn's level and rewards.
  const free = !awakenBurst && !questClear;
  const levelOut = free && !!levelBurst, itemOut = free && !levelBurst && !!itemBurst, repOut = free && !levelBurst && !itemBurst && !!repBurst;
  const affOut = free && !levelBurst && !itemBurst && !repBurst && !!affBurst;
  const queued = [levelBurst, itemBurst, repBurst, affBurst].filter(Boolean).length > 1;
  const showFor = (ms: number) => queued ? 1200 : ms;
  useEffect(() => { if (affBurst && affOut) { const t = setTimeout(() => setAffBurst(null), showFor(2800)); return () => clearTimeout(t); } }, [affBurst, affOut]);
  useEffect(() => { if (levelBurst && levelOut) { const t = setTimeout(() => setLevelBurst(null), showFor(3200)); return () => clearTimeout(t); } }, [levelBurst, levelOut]);
  useEffect(() => { if (repBurst && repOut) { const t = setTimeout(() => setRepBurst(null), showFor(3200)); return () => clearTimeout(t); } }, [repBurst, repOut]);
  useEffect(() => { if (itemBurst && itemOut) { const t = setTimeout(() => setItemBurst(null), showFor(4200)); return () => clearTimeout(t); } }, [itemBurst, itemOut]);
  // The player's own action, typed as the last choice (apart from the creator's test command).
  const [ownAction, setOwnAction] = useState('');
  const [diceRoll, setDiceRoll] = useState<{ result: DiceResult; statName: string; score: number; face: number; done: boolean } | null>(null);
  const [partyResult, setPartyResult] = useState<{ npc: string; accepted: boolean; chance: number; thinking: boolean; temp?: boolean; why?: string } | null>(null);
  // While the story is moving (a reply coming, a scene being read, a talk, fight or roll), the side panel's
  // party invite and stat buttons wait: an invite mid-scene changed the party under a reply being written.
  // A finished talk (only 대화 끝내기 left) no longer holds the panel: the person just talked to can be asked to join (user 2026-11-23).
  const storyBusy = busy || (!!session.mode && !session.talkEnded) || vnPages.length > 0 || !!diceRoll || !!session.pendingCheck || !!session.threat || !!partyResult || !!questClear || care;
  // Every place the story can name, and what gives one a reason: the recent log, the current goal's steps, where the hero stands.
  const storyPlaces = [...new Set([...(game.maps || []).flatMap(m => m.pins.filter(p => p.kind !== 'exit' && p.kind !== 'event').map(p => p.name)), ...cityPlaces(defaultMapGenre(game)).map(([n]) => n)])];
  const pinOf = (s: Session) => (game.maps || []).find(m => m.id === s.mapId)?.pins.find(p => p.id === s.pinId)?.name || '';
  // The one list of places a choice may name: the writer is handed it (now.nearby) and its choices are checked against it (stray).
  const goPlaces = (s: Session) => storyPlaces.filter(p => p !== pinOf(s) && p !== s.scenePlace);
  // Portraits are 2.5-3.3MB and the first-meeting cut-in lasts 1.25s: fetched only when someone stepped out, the art arrived after
  // the cut-in had gone (1.7s through the tunnel, user 2026-11-23). On arrival, the people of this place (and of the city's spots)
  // are fetched ahead, while the arrival scene is being written.
  const preloaded = useRef(new Set<string>());
  useEffect(() => {
    if (view !== 'play') return;
    const pin = pinOf(session), places = [pin, session.scenePlace || '', ...cityPlaces(defaultMapGenre(game)).filter(([, c]) => c === pin).map(([n]) => n)].filter(Boolean);
    for (const src of new Set([...new Set(places)].flatMap(p => placePeople(game, session, p)).map(n => npcImage(game, n)))) {
      if (!src || preloaded.current.has(src)) continue;
      preloaded.current.add(src); new Image().src = src;
    }
  }, [view, game.id, session.pinId, session.scenePlace]); // eslint-disable-line react-hooks/exhaustive-deps
  // The opening's first choices are drawn like any other (the writer's redraw), once per run: before, a prompt of its own
  // (/api/prologue/choices, up to 140자) and fixed lists in the story data made the first set longer than every later one.
  const openedFor = useRef('');
  useEffect(() => {
    if (view !== 'play' || busy || session.gameId !== game.id || session.log.length !== 1 || openedFor.current === session.runId) return;
    openedFor.current = session.runId || '';
    void drawChoicesIfStuck(session, '다음에 할 행동을 고른다.');
  }, [view, busy, session.runId, session.log.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const [typedTalk, setTypedTalk] = useState('');
  const talkStart = session.mode === 'talk' && session.talkNpc ? talkStartIndex(session.log, session.talkNpc) : -1;
  const talkThread = talkStart >= 0 ? session.log.slice(talkStart + 1).map(parseTalk).filter((t): t is TalkLine => !!t) : [];
  // The partner's last line still typing holds the end line, the choices and the way out (lines were cut mid-word, 2026-11-20).
  const lastTalk = talkThread[talkThread.length - 1], talkKey = lastTalk?.speaker === 'npc' ? `${talkStart}:${talkThread.length}:${lastTalk.line}` : '';
  const talkTyping = !!talkKey && typedTalk !== talkKey;
  const choices = session.suggestedActions || [];
  // While the map is open the stage takes the map image's own ratio, so the art fills it edge to edge.
  const [mapRatios, setMapRatios] = useState<Record<string, number>>({});
  const noteMapRatio = (src: string, img: HTMLImageElement) => { if (img.naturalWidth && img.naturalHeight && !mapRatios[src]) setMapRatios(r => r[src] ? r : { ...r, [src]: img.naturalWidth / img.naturalHeight }); };
  async function rememberStory(s: Session) {
    const upTo = s.memory?.upTo || 0;
    // At most 60 entries per call, so an old save without memory catches up over a few turns.
    const target = Math.min(s.log.length - MEMORY_KEEP_RECENT, upTo + 60);
    const run = s.runId || '-';
    if (memoryBusy.current === run || target - upTo < MEMORY_BATCH) return;
    memoryBusy.current = run;
    try {
      const res = await fetch('/api/gm/memory', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ summary: s.memory?.summary || '', pinned: s.memory?.pinned || [], currentGoal: questsOf(s).join(' / '), entries: s.log.slice(upTo, target).map(historyLine) }) });
      const data = await res.json();
      if (!res.ok || typeof data.summary !== 'string') throw new Error(data.error || '장기 기억 갱신 실패');
      // Apply only if this is still the same playthrough and nobody summarized in between.
      setSession(cur => cur.gameId === s.gameId && cur.runId === s.runId && (cur.memory?.upTo || 0) === upTo && cur.log.length >= target && cur.log[0] === s.log[0] ? { ...cur, memory: { summary: data.summary, upTo: target, pinned: [...new Set([...(cur.memory?.pinned || []), ...(Array.isArray(data.pinned) ? data.pinned.filter((x: unknown): x is string => typeof x === 'string') : [])])] } } : cur);
      // Outside of talks, what happened with each met NPC (help, quests, fights, deals) goes into that NPC's own memory too.
      // Talk lines are skipped: they were folded in when the talk ended.
      const batch = s.log.slice(upTo, target).filter(e => !parseTalk(e));
      // Only people the hero has met (talked with): someone only seen or named had nothing of their own to remember, and the
      // memory model answered blank (넬, 핍 and 바레나 for 이현욱, 2026-11-20). Those not in this batch are skipped below.
      const met = metNames(s);
      for (const npc of [...new Set((s.relationships || []).map(r => r.name.trim()))].filter(n => n.length >= 2 && met.includes(n)))
        foldNpcMemory(s, npc, batch.filter(e => e.includes(npc)).map(historyLine));
    } catch (e) { console.warn('장기 기억 갱신 실패', e); }
    finally { if (memoryBusy.current === run) memoryBusy.current = false; }
  }
  // The major model reviews the story in the background after a major scene, or every DIRECTOR_EVERY log entries; the next scene gets its notes.
  const hookPlaces = (s: Session) => {
    const map = (game.maps || []).find(m => m.id === s.mapId), pin = map?.pins.find(p => p.id === s.pinId);
    return { here: s.scenePlace || pin?.name || '', nearby: map && pin ? reachablePins(map, pin).filter(p => p.kind !== 'exit' && p.kind !== 'event').map(p => p.name) : [] };
  };
  // The hand-written stories and jobs of each place, by their hook.
  const placeStoriesOf = (s: Session, places: string[]) => { const mapName = (game.maps || []).find(m => m.id === s.mapId)?.name || '', done = regionDone(s);
    return Object.fromEntries(places.map(n => [n, regionQuestsOf(game).flatMap(r => !inRegion(r, `${mapName} ${n}`) || !placePeople(game, s, n).includes(r.giver) ? [] : !done(r) ? [`${r.kind === 'story' ? '지역 이야기' : '의뢰'} "${r.title}"(${r.giver}) — ${r.hook}`] : []).slice(0, 4)]).filter(([, v]) => v.length)); };
  // The city nearest the player (the one they are in, or the fewest steps away on the map), with its spots: where the jobs to
  // grow on are. The places next to the final boss have no one giving jobs (Howard Lee at 가라앉은 등대, 2026-12-04: growAt was empty).
  const nearestCity = (s: Session): string[] => {
    const map = (game.maps || []).find(m => m.id === s.mapId), pin = map?.pins.find(p => p.id === s.pinId), genre = defaultMapGenre(game), cities = (DEFAULT_MAP_NAMES[genre] || []).slice(1);
    const city = !map || !pin ? '' : cities.includes(map.name) ? map.name : map.pins.filter(p => cities.includes(p.name)).map(p => [p.name, p.id === pin.id ? 0 : mapRoute(map, pin, p.id).length || Infinity] as const).sort((a, b) => a[1] - b[1])[0]?.[0] || '';
    return city ? [city, ...cityPlaces(genre).filter(([, c]) => c === city).map(([n]) => n)] : [];
  };
  // The director's hooks that can be acted on from where the player stands.
  // Only the hooks made for this very place: "여관을 나와 회색 탑 폐허로 간다" (made at the inn) came up again in 아스테라.
  // It also runs when the player stands somewhere it has prepared nothing for (new place, or the hooks here used up a few entries ago).
  async function directStory(s: Session, major: boolean) {
    const upTo = s.directorNotes?.upTo || 0;
    const { here, nearby } = hookPlaces(s);
    // Places around the player without a sketch yet, so wherever they go next the scene GM has people and events to write from.
    const around = [...new Set([here, ...nearby].filter(Boolean))].slice(0, 9), seeds = s.placeSeedsV === PLACE_SEEDS_V ? s.placeSeeds || {} : {}, unseeded = around.filter(n => !seeds[n] && placePeople(game, s, n).length);
    major = major || directorOwed.current;
    const run = s.runId || '-';
    if (directorBusy.current === run) { directorOwed.current = true; return; }
    // A place the notes weren't made for counts too: its hooks are another place's (회색 탑 폐허 ran on 북문 초소's for four turns).
    if ((!major && !unseeded.length && here === (s.directorNotes?.place || here) && s.log.length - upTo < DIRECTOR_EVERY)) return;
    directorBusy.current = run; directorOwed.current = false;
    try {
      const res = await fetch('/api/gm/director', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memory: s.memory?.summary || '', keyFacts: s.memory?.pinned || [], quests: questsOf(s), task: s.task?.text || '', location: here, nearby, recent: s.log.slice(-30).map(historyLine), fresh: s.log.slice(upTo).slice(-30).map(historyLine),
          cast: genreCast(game, s), placeNames: storyPlaces, threads: s.directorNotes?.threads || [],
          seeds: Object.fromEntries(around.filter(n => seeds[n]).map(n => [n, seeds[n]])), unseeded, placePeople: Object.fromEntries(around.map(n => [n, placePeople(game, s, n)])),
          // Where in a city each of its people is (오틸리에 → 상인 주거지): a city sketch put her at 7번 부두 while the scene was told
          // she was at 상인 주거지, and the writer staged no one there (4th test, 2026-11-27).
          spots: Object.fromEntries(around.map(n => [n, placePeople(game, s, n).flatMap(p => { const at = npcWhereabouts(game, s)[p]; return at && at !== n ? [`${p}: ${at}`] : []; })]).filter(([, v]) => v.length)), guides: Object.fromEntries(around.flatMap(n => guideOf(game, s, n) ? [[n, guideOf(game, s, n)]] : [])), placeStories: placeStoriesOf(s, around), consequences: s.directorNotes?.consequences || [],
          // The world as far as the story has gone (later acts stay hidden), and who the hero is: the sketches were bland paperwork without them.
          world: (game.prompt || [game.world, game.rules, game.gm].join('\n')).slice(0, 7000),
          hero: JSON.stringify({ ...(s.characterValues || {}), level: s.level || 1, reputation: reputationRank(s.reputation || 0) }).slice(0, 500),
          // The foe the story ends on and how far it has come: the story heads for it from the start (rumours, then its people).
          finalFoe: finalBoss(game) ? { name: finalBoss(game), place: bossPlace(game) || '', desc: findFoe(defaultMapGenre(game), finalBoss(game)!)?.desc || '' } : null,
          progress: storyProgress(game, s) ? { percent: storyProgress(game, s)!.percent } : null,
          ties: (s.relationships || []).map(r => `${r.name} ${r.affection}`).slice(0, 20), reacted: s.newsSent || [], stories: personalStories(game, s), steps: storyStatus(game, s),
          story: s.storyPlan || '', prologue: s.log[0]?.startsWith('프롤로그:') ? s.log[0].slice(0, 2000) : '' }) });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.fixes)) throw new Error(data.error || '이야기 감독 실패');
      const notes: DirectorNotes = { fixes: data.fixes, hooks: Array.isArray(data.hooks) ? data.hooks : [], threads: Array.isArray(data.threads) ? data.threads : s.directorNotes?.threads || [], consequences: Array.isArray(data.consequences) ? data.consequences : s.directorNotes?.consequences || [], goals: Array.isArray(data.goals) ? data.goals : [], reactions: Array.isArray(data.reactions) ? data.reactions : [], place: here, upTo: s.log.length, at: Date.now() };
      const places: Record<string, string> = data.places && typeof data.places === 'object' ? Object.fromEntries(Object.entries(data.places as Record<string, unknown>).filter(([n, c]) => around.includes(n) && typeof c === 'string' && c.trim()).map(([n, c]) => [n, String(c).trim().slice(0, 600)])) : {};
      const arrive: Record<string, string> = data.arrive && typeof data.arrive === 'object' ? Object.fromEntries(Object.entries(data.arrive as Record<string, unknown>).filter(([n, c]) => around.includes(n) && typeof c === 'string' && c.trim()).map(([n, c]) => [n, String(c).trim().slice(0, 200)])) : {};
      setSession(cur => cur.gameId === s.gameId && cur.runId === s.runId && cur.log[0] === s.log[0] ? { ...cur, directorNotes: { ...notes, reactions: [...(cur.directorNotes?.reactions || []), ...(notes.reactions || [])].filter((r, i, all) => !all.slice(i + 1).some(x => x.who === r.who)).slice(-3) }, placeSeeds: { ...(cur.placeSeedsV === PLACE_SEEDS_V ? cur.placeSeeds || {} : {}), ...places }, placeArrive: { ...(cur.placeSeedsV === PLACE_SEEDS_V ? cur.placeArrive || {} : {}), ...arrive }, placeSeedsV: PLACE_SEEDS_V, ...(typeof data.story === 'string' && data.story.trim() ? { storyPlan: data.story.trim().slice(0, 1500) } : {}) } : cur); // the act is the game's (withStory, from story points), not the director's
    } catch (e) { console.warn('이야기 감독 실패', e); }
    finally {
      if (directorBusy.current === run) directorBusy.current = false;
      const cur = latestSession.current;
      if (directorOwed.current && cur.runId === s.runId && cur.gameId === s.gameId) { directorOwed.current = false; void directStory(cur, false); }
    }
  }
  // The blueprint is asked for as soon as a game starts (while the prologue is read), so the first scene already has it.
  // The point a lost fight turns back to: the first calm moment (no fight, threat, talk or roll) after one the writer marked.
  useEffect(() => {
    const s = session;
    if (!s.gameId || s.mode || s.threat || s.pendingCheck || busy || !s.savePoint) return;
    setSession(x => x === s ? { ...s, savePoint: undefined, rewind: { ...s, savePoint: undefined, rewind: undefined } } : x);
  }, [session, busy]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (session.gameId && session.gameId === game.id && !session.storyPlan) void directStory(session, true); }, [session.gameId, !!session.storyPlan]); // eslint-disable-line react-hooks/exhaustive-deps
  // A GM reply is built from the session as it was when the request left. NPC memories, the story summary and the
  // director's notes are saved in the background meanwhile, so keep the newer ones instead of overwriting them with the snapshot.
  // Waiting for the server to come back: the action that couldn't reach it is sent again then (requestGM).
  const [lost, setLost] = useState<{ retry: () => Promise<void> } | null>(null);
  useEffect(() => {
    if (!lost) return;
    const id = setInterval(() => { void fetch('/api/beta/me?check', { cache: 'no-store' }).then(r => { if (r.ok && !unreachable(r.status)) { clearInterval(id); setLost(null); void lost.retry(); } }).catch(() => {}); }, 5000);
    return () => clearInterval(id);
  }, [lost]);
  // The notes that went out with the request have been used, so their fixes are dropped.
  const keepMemories = (fresh: Session) => (cur: Session): Session => cur.gameId !== fresh.gameId ? fresh : cur.runId !== fresh.runId ? cur : {
    ...fresh, npcNotes: { ...(fresh.npcNotes || {}), ...(cur.npcNotes || {}) }, npcCards: { ...(fresh.npcCards || {}), ...(cur.npcCards || {}) }, placeSeeds: cur.placeSeedsV === PLACE_SEEDS_V ? { ...(fresh.placeSeeds || {}), ...(cur.placeSeeds || {}) } : fresh.placeSeeds, placeArrive: cur.placeSeedsV === PLACE_SEEDS_V ? { ...(fresh.placeArrive || {}), ...(cur.placeArrive || {}) } : fresh.placeArrive, placeSeedsV: cur.placeSeedsV ?? fresh.placeSeedsV,
    memory: (cur.memory?.upTo || 0) > (fresh.memory?.upTo || 0) ? cur.memory : fresh.memory,
    directorNotes: (cur.directorNotes?.at || 0) > (fresh.directorNotes?.at || 0) ? cur.directorNotes : fresh.directorNotes && { ...fresh.directorNotes, fixes: [] },
    metNpcs: [...new Set([...(fresh.metNpcs || []), ...(cur.metNpcs || [])])],
    storyPlan: cur.storyPlan || fresh.storyPlan,
    ...((cur.focusAt ?? -1) > (fresh.focusAt ?? -1) ? { focus: cur.focus, focusAt: cur.focusAt } : {}),
  };
  async function requestGM(message: string, next: Session, event?: { id: string; text: string; trigger: string }, movementAllowed = true, diceResult?: DiceResult, debug = false, reroll = false, interfere = false) {
    if (next.goalCompleted) return;
    const followUp = chained.current; chained.current = false;
    // A reroll adds no scene, so what the player is reading stays where it is.
    if (!reroll) { setFreshFrom(groupLog(next.log).length); setVnPage(0); }
    setBusy(true);
    try {
      // Goals the story gave the player join the quest list now (in the background they'd be lost to the reply built from the old session).
      // Only on the player's own action, not on a scene the game adds in between (the wrap-up after a talk, an arrival).
      const acted = next.log[next.log.length - 1] === `플레이어: ${message}`;
      // Read before goals and reactions are added after the player line.
      const fromTalk = !next.mode && acted ? next.log[next.log.length - 2]?.match(/^시스템: (.+?)[와과]의 대화가 끝났습니다\.$/)?.[1] || '' : '';
      // The director's goals are ideas the writer gets (directorNotes.ideas); a goal comes only from the writer's [맡음] (user 2026-12-01).
      // People elsewhere hearing of what the hero did (the director's reactions) go to the writer as news it may use (user 2026-12-01:
      // logged as fact, they were a second judge of the story); goodwill is only the writer's [호감].
      // Lines already in the log are skipped: a director run that started before the last flush can bring the same ones back.
      // One a person, the newest (5th test: two overlapping runs each had 에드리아 hear of the same alley fight, worded apart).
      const reactions = !reroll && !debug && !next.mode && acted ? next.directorNotes?.reactions || [] : [];
      if (reactions.length) next = { ...next, directorNotes: next.directorNotes && { ...next.directorNotes, reactions: [] }, newsSent: [...(next.newsSent || []), ...reactions.map(worldLine)].slice(-6) };
      // With the way to the final boss open, how the fight would go now, for the scene and the talk (now.bossReady). Getting ready
      // is the boss goal's own path (the ritual, then the fight) and the flashing 상점 button (shopHint); a friend-joins line was
      // tried and dropped (user 2026-12-04: 합류 빼), as was a "힘을 기른다" goal of nearby jobs that kept the hero circling a poster.
      const bossNow = bossOpen(game, next) ? bossOdds(game, next) : undefined;
      // The story moves on the player's choices (2026-11-17); the director's sketch only meets the hero once, on arrival at a place.
      // With an errand open it waits out the arrival scene only, so the errand starts first and the place's person comes in after
      // (넬 after the wolves); held for the whole errand, 넬 never came while the wolf test waited to be reported.
      // Looked up by the map pin too, as the place sketch is: a scene heading (그림우드 숲 가장자리) makes the place a spot inside the pin.
      const pinName = (game.maps || []).find(m => m.id === next.mapId)?.pins.find(p => p.id === next.pinId)?.name || '';
      const hereArrive = next.placeSeedsV === PLACE_SEEDS_V ? next.placeArrive?.[hookPlaces(next).here] || next.placeArrive?.[pinName] || '' : '';
      // Told whenever the hero is there (G12): it was held while a goal was open and shown once, so a place's person could never come.
      const storyNext = !next.mode && !reroll && !debug ? hereArrive : '';
      // A roll's outcome marked 'later' comes back once, two or more player actions after it was rolled; past six it is dropped.
      // Every roll outcome still to come back, with how many actions ago (G13): when it comes back is the writer's ([돌아옴: 그 일]).
      const acts = playerActs(next), comingBack = !next.mode && !reroll && !debug ? (next.echoes || []).map(x => `${x.text} (${acts - x.at}행동 전)`) : [];
      const map = (game.maps || []).find(m => m.id === next.mapId);
      const pin = map?.pins.find(p => p.id === next.pinId);
      const where = regionWhere(game, next);
      // The opening and the starting gear matter only at the start; later the story memory carries them.
      const early = playerActs(next) < 5;
      // Full profiles go only to people on stage, in the party, or in play right now (recent lines, the place sketch, a quest's next
      // person); everyone else stays a name in knownNpcs. Up to 24 profiles went every turn.
      const lately = [...next.log.slice(-8), next.placeSeeds?.[next.scenePlace || ''] || '', next.placeSeeds?.[pin?.name || ''] || ''].join(' ');
      let gmRequest = {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptUpToAct(game.prompt || [game.world, game.rules, game.gm].join('\n'), chaptersOpen(game, next)).slice(0, PROMPT_LIMIT),
          action: message, fromTalk, typedAction: !next.mode && acted && next.typed === true, history: recentHistory(next).map(historyLine), withThisNpc: next.mode === 'talk' ? npcHistory(next, next.talkNpc || '') : [], memory: next.memory?.summary || '', keyFacts: next.memory?.pinned || [], ...(next.mode === 'talk' ? { hero: prologueText(game).slice(0, 1500) } : {}), prologue: early ? prologueText(game) : '', movementAllowed, diceResult: diceResult || null, 
          talkPurpose: next.mode === 'talk' && next.talkPurpose && next.talkPurpose.npc === next.talkNpc ? next.talkPurpose.action : '', closeTalk: next.mode === 'talk' && message.trim() === (next.talkAccept || TALK_ACCEPT), debug, reroll, interfere, ...(followUp ? { followUp: true } : {}), ...(next.mode === 'talk' && next.termsSaid ? { termsSaid: true } : {}), previousChoices: reroll ? next.suggestedActions || [] : [], mode: next.mode || '', genre: defaultMapGenre(game), talkTurns: next.mode === 'talk' ? talkTurns(next) : 0, npc: next.mode === 'talk' ? next.talkNpc || '' : next.combat?.npc || '', monsters: writerFoes(game, next).map(m => ({ name: m.name, power: m.power, desc: m.desc, boss: !!m.boss })), combat: next.mode === 'combat' && next.combat ? { monster: !!next.combat.monster, foeDesc: next.combat.foeDesc || '', round: next.combat.round, enemyHp: next.combat.enemyHp, enemyMaxHp: next.combat.enemyMaxHp, itemUse: next.combat.itemUse || '' } : null,
          initialEquipment: !early ? '' : combinedStartingItems(game.prompt || "", game.startingEquipment || "").filter(n => !storyReplaces(game, n)).join(", "),
          ruleEquipment: !early ? [] : extractRuleItems(game.prompt || "").filter(r => !storyReplaces(game, r.name)),
          state: {
            directorNotes: next.directorNotes && (next.directorNotes.fixes.length || next.directorNotes.threads?.length || next.directorNotes.goals?.length || reactions.length) ? { fixes: next.directorNotes.fixes, threads: next.directorNotes.threads || [], goals: next.directorNotes.goals || [], news: reactions.map(r => `${r.who} — ${r.text}`) } : undefined,
            ...(next.mode === 'talk' && next.talkNpc ? { heroVoice: registerFor(next, next.talkNpc) } : {}),
            storyNext, comingBack, time: timeOfDay(next), foundHere: foundHere(game, next), searchHere: searchHere(game, next), settled: next.settled || [],
            ...(f => !next.mode && f.length ? { storyFoes: f.map(x => ({ name: x.foe, where: x.at.join(', '), ...(x.at.some(a => where.includes(a)) ? { waitsHere: true } : {}), ...(x.person ? { person: true } : {}), what: x.then })) } : {})(storyFights(game, next)), relationships: next.relationships || [], ...gmGoal(game, next),
            // With the way to the final boss open, how it would go now (tester 2026-12-04); ready at an even fight.
            ...(bossNow ? { bossReady: { winRate: `${Math.round(bossNow.winRate * 100)}%`, recommended: formatPower(bossReady(game)), mine: formatPower(bossNow.mine), ready: !bossShort(game, next) } } : {}), jobs: offerableJobs(game, next).map(j => j.giver ? `${j.q} (맡기는 사람: ${j.giver})` : j.q), jobsLater: laterMainSteps(game, next), openGoals: questsOf(next), partyJobs: next.tempParty || {}, prices: `${rewardGuide(next.level || 1)} · ${(POTIONS[defaultMapGenre(game)] || POTIONS.fantasy).name} ${potionPrice(next.level || 1)}골드`, gold: next.characterGold ?? startGold(game), reputation: next.reputation || 0, reputationRank: reputationRank(next.reputation || 0), recentFoes: next.recentFoes || [], party: next.party || [], partyLevels: Object.fromEntries((next.party || []).map(n => [n, npcLevel(next, n) || 3])),maxQuests: MAX_QUESTS,goalCompleted:!!next.goalCompleted,
            availableImages: [...(game.npcPortraits||[]).filter(n=>n.image).map(n=>`${n.name}::기본`),...(game.imageCells||[]).flatMap(cell=>{const row=(game.imageRows||[]).find(r=>r.id===cell.rowId);const col=(game.imageColumns||[]).find(c=>c.id===cell.columnId);return row&&col?[`${row.name}::${col.name}`]:[];})],
            currentMapId: map?.id || '', mapName: map?.name || '', locationName: next.scenePlace || pin?.name || '', mapPin: pin?.name || '', locationDescription: pin?.description || '',
            // The director's sketch of who is here and what is going on (made in the background); the scene GM writes from it.
            placeSeed: next.placeSeedsV !== PLACE_SEEDS_V ? '' : next.placeSeeds?.[next.scenePlace || ''] || next.placeSeeds?.[pin?.name || ''] || '',
            // Before the director has sketched a place (a fresh game's first stop), the writer still gets what the region
            // already holds; with nothing, it made up a spilled-flour chore while 카시아's job sat unused.
            localStories: Object.values(placeStoriesOf(next, [...new Set([next.scenePlace || '', pin?.name || ''].filter(Boolean))])).flat().slice(0, 4),
            locations: (game.maps || []).flatMap(worldMap => worldMap.pins.map(p => ({ id: p.id, mapId: worldMap.id, mapName: worldMap.name, name: p.name, kind: p.kind, description: p.description || '', targetMapId: p.targetMapId || '', targetPinId: p.targetPinId || '' }))),
            adjacentLocationIds: (map?.pins||[]).filter(p=>p.kind!=='event').map(p => p.id),
            // The writer's places are the ones its choices are checked against (goPlaces): handed every reachable place, its choices
            // headed to them and were drawn again; told only those, it named the city's guild from the world text and lost it.
            adjacentLocations: goPlaces(next).map(n => { const p = (game.maps || []).flatMap(m => m.pins).find(q => q.name === n); return { id: p?.id || n, name: n, kind: p?.kind || 'spot' }; }),
            knownNpcs: knownNpcNames(game, next),
            // The people of this world: the ones with portraits. Nobody else goes on stage (user 2026-11-26).
            npcNames: [...new Set([...(game.npcPortraits || []).map(n => n.name), ...(DEFAULT_NPC_NAMES[defaultMapGenre(game)] || [])])],
            // Where the story people off stage are, so the writer doesn't bring them to wherever the hero goes.
            whereabouts: Object.entries(npcWhereabouts(game, next)).filter(([n]) => ![next.talkNpc, ...(next.sceneNpcs || []), ...(next.party || [])].includes(n)).map(([n, at]) => `${n}: ${at}`),
            // The genre's cast with what each wants, hides and when it comes out. The writer had only their names, so it met
            // nobody at 한나's inn or 브리아's guild and made up a 마르타 instead.
            cast: storyCastFull(game, next) ? genreCast(game, next).filter(t => (next.relationships || []).some(r => r.name === t.replace(/^\[GM\]\s*/, '').split('(')[0].trim())) : genreCast(game, next), ...(storyCastFull(game, next) ? { storyCastFull: true } : {}),
            ...(decisionNow(game, next).length ? { decision: decisionNow(game, next) } : {}), recentFights: Object.entries(next.clashed || {}).flatMap(([n, at]) => { const ago = playerActs(next) - at; return ago < CLASH_RECENT ? [`${n} (${ago}행동 전)`] : []; }), passedBy: passedBy(next), storyPlan: next.storyPlan || '', sceneNpcs: next.sceneNpcs || [], handledNpcs: next.handledNpcs || [], npcProfiles: npcProfiles(game, next).filter(p => (p.inScene || p.inParty || lately.includes(p.name))),
            // Everyone else the hero has met, in one line each (G16): the full card goes only to who is here or just named.
            metPeople: (next.relationships || []).filter(r => !npcProfiles(game, next).some(p => p.name === r.name && (p.inScene || p.inParty || lately.includes(p.name)))).slice(0, 20).map(r => ({ name: r.name, relation: r.relation, affection: r.affection })),
            event: event?.text || '', eventTrigger: event?.trigger || '', currentInteractionEvent: pin?.eventTrigger === 'interact' ? pin.eventText || '' : '',
            characterValues: next.characterValues || {}, trainableStats: growthFields(game).map(f => ({ id: f.id, name: f.name })), hp: next.hp, maxHp: maxHpOf(game, next), level: next.level || 1, xp: next.xp || 0, inventory: next.inventory || [], items: (next.inventory || []).map(n => { const it = infoOf(n, next.itemInfo); return { name: n, grade: GRADE_LABELS[it.grade], kind: KIND_LABELS[it.kind], skill: it.skill?.name || '' }; }), equipped: next.equipped || {}, flags: next.flags || [], roll: next.roll
          }
        } satisfies GmBody)
      };
      // A scene is written by the story model and shown as it streams in; the same request then goes back with that text so the
      // game reads its numbers (HP, items, people, quests) and choices out of it. A redraw is written the same way (choices only,
      // read with no second model call), so every scene choice comes from one rule. Talks and fights keep one call.
      // Talk replies are written the same way but not shown while streaming: the server's reading of them can drop lines, and
      // the player saw the partner's words rewritten. Only the final bubble is shown.
      const talking = next.mode === 'talk';
      // The writer judges every scene and talk reply: when it fails it is asked once more, never replaced by the bookkeeper.
      const fightStart = next.mode === 'combat' && next.combat?.round === 0 && !next.combat?.itemUse;
      if ((!next.mode || fightStart || (talking && !reroll)) && !debug) {
        let got = false, refused = '', cut = false;
        for (let tries = 0; tries < 2 && !got; tries++) try {
          const w = await fetch('/api/gm', { ...gmRequest, body: JSON.stringify({ ...JSON.parse(gmRequest.body), phase: 'write' }) });
          cut = unreachable(w.status); if (cut) continue;
          // Turned away by the server (turns used up, signed out, the beta's day full): its reason is shown, not a writer failure.
          if (w.status === 401 || w.status === 429) { refused = String((await w.json().catch(() => ({}))).error || ''); break; }
          if (w.ok && w.body && (w.headers.get('Content-Type') || '').startsWith('text/plain')) {
            const rd = w.body.getReader(), dec = new TextDecoder();
            let written = '';
            for (;;) { const { done, value } = await rd.read(); if (done) break; written += dec.decode(value, { stream: true }); const shown = written.split(/(?:^|\n)\s*-{3,}/)[0]; if (!next.mode && !reroll) setLiveScene(shown); }
            // A scene with a quote left empty ("쪽지에는 이라고 적혀") is written once more; the server doesn't charge a turn for
            // the same action written again (beta.ts turnBlock).
            if (!talking && tries === 0 && blankQuote(written.split(/(?:^|\n)\s*-{3,}/)[0])) continue;
            if (written.split(/(?:^|\n)\s*-{3,}/)[0].trim().length > (talking ? 1 : 40) || reroll || (!talking && /\[(판정|대화)\s*[:：]/.test(written)) || /^\s*\[(안\s*됨|이동|전투)\s*[:：]/m.test(written)) { gmRequest = { ...gmRequest, body: JSON.stringify({ ...JSON.parse(gmRequest.body), sceneText: written }) }; got = true; }
          }
        } catch (e) { console.warn('장면 쓰기 실패', e); cut = true; }
        if (!got && !refused && cut) throw OFFLINE();
        if (!got) throw refused ? Object.assign(new Error(refused), { fromServer: true }) : new Error('장면 AI가 글을 쓰지 못했습니다. 다시 시도해 주세요.');
      }
      const res = await fetch('/api/gm', gmRequest).catch(() => { throw OFFLINE(); });
      if (unreachable(res.status)) throw OFFLINE();
      let data = await res.json();
      // fromServer: the route already logged it (or it is a usage limit), so the page doesn't report it again.
      if (!res.ok) throw Object.assign(new Error(data.error || 'AI 요청 실패'), { fromServer: true });
      // The writer turned a typed action or line down: the host's words stand as their own entry, the player's line is taken
      // back and the choices on offer stay (what /api/gm/judge did before, user 2026-11-27).
      const back = typedFrom.current;
      typedFrom.current = null;
      if (typeof data.refused === 'string' && data.refused && back) {
        const said = [`플레이어: ${message}`, `대화-나: ${message}`];
        setSession(x => ({ ...x, suggestedActions: back.suggestedActions, choiceDest: back.choiceDest, choiceTalk: back.choiceTalk, choiceFight: back.choiceFight, log: [...x.log.filter((l, i) => !(i === x.log.length - 1 && said.includes(l))), `사회자: 「${message}」 — ${data.refused}`] }));
        return;
      }
      // A typed action that has to go somewhere first: the map moves the hero and the arrival is written there.
      if (!next.mode && typeof data.moveTo === 'string' && data.moveTo) {
        const meet = typeof data.meet === 'string' && knownNpcNames(game, next).includes(data.meet) ? data.meet : '';
        chained.current = true;
        const went = await travel(message, { ...next, choiceDest: { ...(next.choiceDest || {}), [message]: data.moveTo } }, meet, true);
        chained.current = false;
        if (went) return;
      }
      // A typed attack: the game opens that fight (a person here, or a beast of this world).
      if (typeof data.fightNow === 'string' && data.fightNow) {
        const [foe, how = ''] = String(data.fightNow).split('|').map(x => x.trim()), genre = defaultMapGenre(game), beast = findFoe(genre, foe) || foeInText(genre, foe);
        // A person of this world the writer has the hero fight (G35); not only someone the game had on stage.
        const person = knownNpcNames(game, next).includes(foe) && !(next.party || []).includes(foe);
        const opened: Session = next.mode === 'talk' && next.talkNpc
          ? { ...next, mode: undefined, talkNpc: undefined, talkEnded: undefined, suggestedActions: [], log: [...next.log, `시스템: ${next.talkNpc}${josa(next.talkNpc, '와')}의 대화가 끝났습니다.`] }
          : { ...next, suggestedActions: [] };
        if (next.mode === 'talk' && next.talkNpc && (person || beast)) void rememberTalk(next, next.talkNpc);
        if (person || beast) chained.current = true;
        if (person) { await startFight(foe, opened, false, how); chained.current = false; return; }
        // From a redraw the scene already showed it charging: the fight starts at once (told).
        if (beast) { await startMonsterFight(beast, opened, '', undefined, reroll, true); chained.current = false; return; }
      }
      // A tag that leads nowhere the game has (no such place on the map, no such foe here): the action is taken back as it was.
      if ((data.moveTo || data.fightNow) && !String(data.text || data.line || '').trim()) {
        const was = back || next, said = [`플레이어: ${message}`, `대화-나: ${message}`];
        setSession(x => ({ ...x, suggestedActions: was.suggestedActions, choiceDest: was.choiceDest, choiceTalk: was.choiceTalk, choiceFight: was.choiceFight, log: [...x.log.filter((l, i) => !(i === x.log.length - 1 && said.includes(l))), `시스템: 「${message}」 — 지금 그렇게 할 수 있는 곳이나 상대가 없습니다.`] }));
        return;
      }
      // A reroll only swaps the choices; the log and state stay as they were.
      if (reroll) {
        const fresh = Array.isArray(data.choices) ? data.choices.filter((v: unknown): v is string => typeof v === 'string' && v.trim().length > 0).map((v: string) => v.trim().slice(0, 140)).slice(0, 4) : [];
        const read = (k: string) => data[k] && typeof data[k] === 'object' ? data[k] as Record<string, string> : undefined;
        if (fresh.length) setSession(s => ({ ...s, suggestedActions: fresh, choiceDest: read('goes'), choiceTalk: read('talks'), choiceFight: read('fights') })); else setNotice('새 선택지를 받지 못했습니다. 다시 시도해 주세요.');
        return;
      }
      // A talk takes no roll: its reply is final once shown.
      if (!diceResult && !next.mode && data.check && typeof data.check === 'object') {
        const check = data.check;
        const ability = String(check.ability || '').toLowerCase();
        const valid = (game.characterConfig || defaultCharacterConfig()).fields.some(f => f.id.toLowerCase() === ability && f.kind === 'number');
        const dc = Number(check.dc);
        if (valid && Number.isFinite(dc) && dc >= 1 && dc <= 40) {
          const weight = weightOf(check.weight) || weightOf(dc) || 'normal', impact = impactOf(check.impact);
          // The writer asked for this roll, so it is rolled (user 2026-12-01: the game no longer waves small ones through).
          const pending: DiceCheck = { ...(typeof check.person === 'string' ? { person: check.person } : {}), ability, weight, impact, dc: checkDc(weight, next.level || 1), label: String(check.label || '능력').slice(0, 60), reason: String(check.reason || '행동 결과를 판정합니다.').slice(0, 200), action: message, success: String(check.success || '').slice(0, 80), failure: String(check.failure || '').slice(0, 80), back: (session.suggestedActions || []).filter(a => a !== message) };
          setSession(keepMemories({ ...next, suggestedActions: [], pendingCheck: pending, lastCheck: null, log: [...next.log, ...(String(data.text || '').trim() ? [`GM: ${asYou(data.text)}`] : []), `시스템: ${pending.label} · DC ${pending.dc} — 주사위를 굴려주세요.`] }));
          return;
        }
      }
      // Dev only: keep the turn so the tests can replay it (app/api/dev/turn-record).
      // Locally (dev) every turn goes to .next/turn-records.jsonl; a public beta visitor's goes to beta-data for the dashboard.
      if (publicBeta || process.env.NODE_ENV !== 'production') void fetch(publicBeta ? '/api/beta/record' : '/api/dev/turn-record', { method: 'POST', body: JSON.stringify({ at: new Date().toISOString(), gameId: game.id, session: next, data, message, ctx: { event, diceResult, debug } }) }).catch(() => {});
      const out = applyReply(game, { ...next, turns: turnsPlayed(next) + 1 }, data, message, { event, diceResult, debug });
      // shortcut: the writer's crisis answer is known by the hotline it names (자살예방 상담전화 109); have it write a tag if this misses one.
      if (/자살\s*예방|상담\s*전화\W*109/.test(JSON.stringify([data.line, data.parts, data.text]))) setCare(true);
      if (out.notice) setAffBurst({ lines: out.notice.split(' · '), key: Date.now() });
      if (out.repBurst) setRepBurst({ ...out.repBurst, key: Date.now() });
      // The ending turn's goals close under GAME CLEAR, without a quest clear window of their own (user 2026-12-03).
      if (out.questClear && !out.session.goalCompleted) { reportClearAgain(next, out.questClear.quests, '턴 결과'); setQuestClear(prev => mergeClear(prev, { ...out.questClear!, key: Date.now() })); }
      if (out.levelBurst) setLevelBurst({ level: out.levelBurst, key: Date.now() });
      setSession(keepMemories(out.session));
      const joined = Object.keys(out.session.tempParty || {}).find(n => !next.tempParty?.[n]);
      if (joined) setPartyResult({ npc: joined, accepted: true, chance: 1, thinking: false, temp: true });
      void rememberStory(out.settled); void directStory(out.settled, out.major);
      // An ended talk waits on 대화 끝내기, which offers its ways on (the settled action first) as choices (endTalk).
      const after = Array.isArray(data.afterChoices) ? data.afterChoices.filter((c: unknown): c is string => typeof c === 'string').slice(0, 3) : [];
      if (next.mode === 'talk' && out.session.talkEnded && typeof data.nextAction === 'string' && data.nextAction) { setSession(keepMemories({ ...out.session, talkNext: data.nextAction, talkChoices: after.length ? after : undefined, talkTask: typeof data.task === 'string' && data.task ? data.task : undefined, talkJoin: data.joins === true || undefined })); return; }
      if (next.mode === 'talk' && out.session.talkEnded && after.length) { setSession(keepMemories({ ...out.session, talkChoices: after })); return; }
      if (!reroll) await drawChoicesIfStuck(out.session, message);
    } catch (err) {
      // The server didn't answer (a deploy, the tunnel down): nothing of this action is applied; play waits and sends it
      // again once the server is back (12-01: a tester's paid answer failed as "the writer failed" while the server was down).
      if ((err as { offline?: boolean })?.offline) { setLost({ retry: () => requestGM(message, next, event, movementAllowed, diceResult, debug, reroll, interfere) }); return; }
      if (publicBeta && !(err as { fromServer?: boolean })?.fromServer) reportBug('turn', err);
      setSession(s => ({ ...s, log: [...s.log, `시스템: ${err instanceof Error ? err.message : 'AI 연결 실패'}`] }));
    } finally { setBusy(false); }
  }
  // Map marker is managed independently from the retired image matrix.
  const playerBaseImage = undefined;
  // Every move the player makes goes through routeFor (core.ts), the one place that decides it; this carries it out.
  // true when the action was a move (made, or refused with the reason and fresh choices). logged: the player's line is in the log.
  // Where the action goes is the AI's reading of it (choiceDest, user 2026-11-26); one it didn't read stays where the hero is.
  const routeOf = (s: Session, text: string) => { const to = s.choiceDest?.[text]; return to ? routeFor(game, s, `${to}로 간다`) : undefined; };
  async function travel(text: string, base: Session, meet = '', logged = false): Promise<boolean> {
    const r = routeOf(base, text);
    if (!r) return false;
    if (r.pin) await moveTo(r.pin, text, base, meet, !logged, r.place);
    else if (r.place) await walkInTown(r.place, text, base, meet, !logged);
    else { const refused: Session = { ...base, suggestedActions: [], log: [...base.log, ...(logged ? [] : [`플레이어: ${text}`]), `시스템: ${r.why}`] }; setSession(refused); await drawChoicesIfStuck(refused, text); }
    return true;
  }
  // A walk to another place in the same city: the scene moves there and the arrival is written.
  // People stay behind, as on a map move; the person the player came to talk to waits there.
  async function walkInTown(place: string, intent: string, base: Session, meet = '', logIntent = true) {
    const arrived: Session = { ...base, scenePlace: place, sceneNpcs: [], handledNpcs: [], suggestedActions: [], lastCheck: null, log: [...base.log, ...(intent && logIntent ? [`플레이어: ${intent}`] : []), `시스템: ${place}${josa(place, '로')} 이동했습니다.`] };
    setSession(arrived);
    // The writer is told it was a short walk in this city: told the map move's "가는 길은 한 문장으로" it wrote days on the
    // road for a walk across 사레타 (4차 T566), reading the map hops just before as one long journey.
    const city = (game.maps || []).find(m => m.id === base.mapId)?.pins.find(p => p.id === base.pinId)?.name || '';
    const walked = `${city ? `${city} 안에서 ` : ''}걸어서 잠깐 온 곳입니다. `;
    await requestGM(`시스템이 이동을 확정했습니다. 플레이어가 ${place}에 도착했습니다. ${walked}${meet ? arrivalToMeet(meet, intent) : `${setOffWith(intent)}도착하자마자 그 일을 시작한 장면을 쓰세요.`}`, arrived, undefined, false);
  }
  // meet: the person the player came to talk to. They wait at the destination; the talk itself opens from there.
  // logIntent: false when the player's line is already in the log (the scene showed them setting off).
  async function moveTo(p: MapPin, intent = '', base: Session = session, meet = '', logIntent = true, at?: string) {
    if (busy || base.pendingCheck || base.goalCompleted) return;
    const map = (game.maps || []).find(m => m.id === base.mapId);
    const here = map?.pins.find(x => x.id === base.pinId);
    const route = map && here ? mapRoute(map, here, p.id) : [];
    if (!map || !route.length) return;
    setMapOpen(false);
    const genre = defaultMapGenre(game);
    // A move goes where the map lets the player go: the next place on the way, one step at a time (user 2026-11-27).
    // A far place used to be reached in one action through every place between (4차: 3 places in one go), unlike the map.
    const headedFor = route.length > 1 ? p : undefined;
    // The final boss's place stays shut under an even fight (user 2026-12-04: 권장 전투력이 안 되면 못 가게; only the boss's place,
    // not the altar: 그냥 보스 쪽 못 가게만), on the way there too; worked out now, not from the last scene, so gear just bought or
    // a level gained counts at once.
    const boss = bossPlace(game), shutAt = boss && bossOpen(game, base) && [p.name, route[0].name].includes(boss) ? boss : undefined, odds = shutAt ? bossOdds(game, base) : undefined;
    if (odds && bossShort(game, base)) {
      const shut = shutAt!;
      void confirmBox({ icon: <Skull size={30}/>, title: '아직 갈 수 없습니다', text: `${shut}${josa(shut, '은')} ${finalBoss(game)}${josa(finalBoss(game), '와')}의 결전을 치를 곳입니다. 권장 전투력 ${formatPower(bossReady(game))} 이상부터 갈 수 있습니다. 지금 내 전투력 ${formatPower(odds.mine)}. 장비를 구매하거나 동료와 합류하세요.`, ok: '확인', tone: 'danger', alone: true });
      if (intent) { const stopped: Session = { ...base, suggestedActions: [], log: [...base.log, ...(logIntent ? [`플레이어: ${intent}`] : []), `시스템: ${shut} 이동 불가 — 아직 힘이 모자랍니다 (전투력 ${formatPower(odds.mine)} / 권장 ${formatPower(bossReady(game))})`] }; setSession(stopped); await drawChoicesIfStuck(stopped, intent); }
      return;
    }
    if (headedFor) { p = route[0]; at = undefined; meet = ''; }
    const session: Session = base;
    let destinationMap = map;
    let destinationPin = p;
    if (p.kind === 'exit') {
      const blocked = p.requiredItem && !(session.inventory || []).includes(p.requiredItem) ? `${p.requiredItem} 아이템이 필요합니다.` : p.requiredFlag && !(session.flags || []).includes(p.requiredFlag) ? `${p.requiredFlag} 조건이 필요합니다.` : '';
      const target = (game.maps || []).find(m => m.id === p.targetMapId);
      const targetPin = target?.pins.find(x => x.id === p.targetPinId) || target?.pins.find(x => x.kind === 'start') || target?.pins.find(x => x.kind !== 'exit' && x.kind !== 'event');
      if (blocked || !target || !targetPin) { const stopped: Session = { ...session, suggestedActions: [], log: [...session.log, `시스템: ${p.name} 이동 불가 — ${blocked || '연결된 목적지가 없습니다.'}`] }; setSession(stopped); await drawChoicesIfStuck(stopped, intent); return; }
      destinationMap = target; destinationPin = targetPin;
    }
    const key = `${destinationMap.id}:${destinationPin.id}`;
    const arrivalText = destinationPin.eventTrigger !== 'interact' ? destinationPin.eventText?.trim() || '' : '';
    const arrival = arrivalText && (!destinationPin.eventOnce || !(session.triggeredEvents || []).includes(key)) ? { id: key, text: arrivalText, trigger: 'enter' } : undefined;
    // NPCs stay behind; the GM reports who is at the new place.
    const next: Session = ({ ...session, mapId: destinationMap.id, pinId: destinationPin.id, scenePlace: at, travel: undefined, sceneNpcs: [], handledNpcs: [], mode: undefined, talkNpc: undefined, combat: null, suggestedActions: [], lastCheck: null,
      triggeredEvents: arrival && destinationPin.eventOnce ? [...(session.triggeredEvents || []), key] : session.triggeredEvents,
      log: [...session.log, ...(intent && logIntent ? [`플레이어: ${intent}`] : []), `시스템: ${destinationMap.name} / ${destinationPin.name}${josa(destinationPin.name, '로')} 이동했습니다.`] });
    const place = `${destinationPin.name} ${destinationPin.description || ''}`;
    // Who or what meets the hero here is the writer's ([전투:], [대화:]), from storyFoe, monsters and whereabouts (user 2026-12-01):
    // the game no longer rolls an encounter or sets the story's foe on arrival.
    setSession(next);
    // On the way: what the player set out to do is for the far place, so this scene is the stop here, not that job.
    const onTheWay = headedFor ? `플레이어는 ${headedFor.name}${josa(headedFor.name, '로')} 가는 길이고(하려던 일: ${intent}), ${headedFor.name}까지는 ${route.slice(1).map(x => x.name).join(' → ')}${josa(headedFor.name, '로')} 이어지는 길입니다(다음에 지날 곳: ${route[1].name}). 이곳에 들어선 장면을 쓰세요.` : '';
    await requestGM(`시스템이 이동을 확정했습니다. 플레이어가 ${destinationPin.name}에 도착했습니다. ${onTheWay || (meet ? arrivalToMeet(meet, intent) : intent ? `${setOffWith(intent)}가는 길은 한 문장으로 줄이고, 도착하자마자 그 일을 시작한 장면을 쓰세요.` : '도착한 장면을 묘사하세요.')}`, next, arrival, false);
  }
  // How a monster in the way would fight now: the threat card and the final boss warning read the same numbers.
  const threatOdds = (t: NonNullable<Session['threat']>) => { const foe = t.monster ? findFoe(defaultMapGenre(game), t.npc) : undefined; return foe ? fightOdds(game, session, sealed(game, session, foeCombat(t, foe.power, t.level ?? foeLevel(game, session, foe), !!foe.boss, game))) : undefined; };
  async function faceThreat() {
    const t = session.threat;
    if (busy || !t) return;
    // The final boss is not entered at a hopeless 승률 without saying so; the player may still fight.
    const odds = t.npc === finalBoss(game) ? threatOdds(t) : undefined;
    if (odds && bossShort(game, session) && !await confirmBox({ icon: <Skull size={30}/>, title: '아직 이릅니다', text: `권장 전투력 ${formatPower(bossReady(game))}, 지금 내 전투력 ${formatPower(odds.mine)}. 더 강해져서 오십시오.`, ok: '그래도 싸운다', tone: 'danger' })) return;
    const base: Session = { ...session, threat: undefined };
    const foe = t.monster ? findFoe(defaultMapGenre(game), t.npc) : undefined;
    if (foe) await startMonsterFight(foe, base, t.lead || '', t.level, t.told);
    else await startFight(t.npc, base, true);
  }
  async function fleeThreat() {
    const t = session.threat;
    if (busy || !t) return;
    // Running away always works, at a price in reputation (never below 0): user 2026-12-01 "늘 성공 하잖아 대신 패널티 있고".
    const practiced = train(session, [statLike(game, AGILITY)], 2);
    const repBefore = session.reputation || 0, repAfter = Math.max(0, repBefore - FLEE_REPUTATION);
    const back = t.fleeTo && (game.maps || []).find(m => m.id === t.fleeTo!.mapId)?.pins.find(p => p.id === t.fleeTo!.pinId);
    const escaped: Session = { ...practiced, reputation: repAfter, threat: undefined, ...(t.monster ? {} : { clashed: { ...(session.clashed || {}), [t.npc]: playerActs(session) } }), ...(back ? { mapId: t.fleeTo!.mapId, pinId: back.id, sceneNpcs: [] } : {}), handledNpcs: [...new Set([...(session.handledNpcs || []), t.npc])], sceneNpcs: (back ? [] : (session.sceneNpcs || []).filter(n => n !== t.npc)), suggestedActions: [],
      log: [...session.log, `시스템: 도망 성공 — ${t.npc}에게서 벗어났습니다.${back ? ` ${back.name}${josa(back.name, '로')} 물러났습니다.` : ''}`, ...(repAfter !== repBefore ? [`시스템: 명성 -${repBefore - repAfter} (${repAfter})`] : [])] };
    setSession(escaped);
    await requestGM(`${t.npc}에게서 간신히 도망쳤습니다.${back ? ` 왔던 길을 되짚어 ${back.name}${josa(back.name, '로')} 물러났습니다.` : ''} 도망친 직후의 장면을 묘사하세요.`, escaped, undefined, false);
  }
  // Monsters and hostile gangs are enemies on sight: straight into combat, never into the relationship list.
  async function startMonsterFight(foe: Foe, base: Session, lead = '', met?: number, told = false, heroStarts = false) {
    const level = met ?? foeLevel(game, base, foe), stats = enemyStats(level, !!foe.boss, foeTraits(foe.name)?.build), edge = fightEdge(game, base, foe.name);
    // Shown as it will fight from the first frame, gear included (user 2026-12-03: 29/29 showed, then 69): no stand-in numbers.
    const next: Session = { ...base, hp: edge.hp, mode: 'combat', talkNpc: undefined, combat: readied({ npc: foe.name, monster: true, boss: !!foe.boss, level, lethal: true, foeDesc: foe.desc, power: foe.power, openCut: edge.openCut, enemyHp: stats.hp, enemyMaxHp: stats.hp, enemyDc: stats.dc, enemyDamage: stats.damage, round: 0 }, { hp: stats.hp, dc: stats.dc, damage: stats.damage, power: foe.power }, game),
      npcCombat: { ...(base.npcCombat || {}), [foe.name]: { hp: stats.hp, dc: stats.dc, damage: stats.damage, power: foe.power } },
      suggestedActions: [], lastCheck: null, log: [...base.log, ...(base.log[base.log.length - 1]?.startsWith(`시스템: 습격! ${foe.name}`) ? [] : [heroStarts ? `시스템: 전투 시작! ${foe.name}에게 덤벼듭니다.` : `시스템: 습격! ${foe.name}${josa(foe.name, '이')} 나타났습니다.`]), ...edge.log] };
    // A foe the scene already showed attacking starts at once: one more scene told the same charge again (2026-11-20 log: wolves x3).
    if (told && next.combat) { const combat = startCombat(next.combat, next.npcCombat?.[foe.name], game); setSession({ ...next, combat, log: [...next.log, battleIntro(combat, next.hp, maxHpOf(game, next))] }); return; }
    setSession(next);
    await requestGM(`${lead ? lead + ' ' : ''}${heroStarts ? `${foe.name}(${foe.desc})에게 덤벼듭니다. 전투가 시작됩니다.` : `${foe.name}(${foe.desc})${josa(foe.name, "이")} 덮쳐 옵니다. 전투가 시작됩니다.`}${edge.note}`, next);
  }
  // Goodwill a meeting set or moved, spelled out like every other change: the relationship tab showed numbers the log never had (2026-11-19 playtest).
  const meetNotes = (before: Session, after: Relationship[], npc: string) => { const was = (before.relationships || []).find(r => r.name.trim() === npc.trim()), now = after.find(r => r.name.trim() === npc.trim()); const diff = now ? now.affection - (was?.affection ?? 0) : 0; return now && diff ? [`시스템: ${npc} ${was ? '호감도' : '첫인상'} ${diff > 0 ? '+' : ''}${diff} (${attitudeTier(now.affection).label})`] : []; };
  function meetNpc(s: Session, npc: string): Relationship[] {
    const types = relationshipTypes(game), list = [...(s.relationships || [])];
    if (!list.some(p => p.name.trim().toLocaleLowerCase() === npc.trim().toLocaleLowerCase())) list.push({ id: makeId(), name: npc, relation: types[0] || '초면', affection: 0 });
    return list;
  }
  // A scene that leaves the player nothing to do (no choices, no one stepping up, no roll, no fight) gets choices drawn for it
  // as it stands. Before, stand-in lines ("주변을 살펴본다") filled the gap whenever a scene stopped short.
  async function drawChoicesIfStuck(s: Session, action: string) {
    const waiting = (s.sceneNpcs || []).some(n => !(s.handledNpcs || []).includes(n) && !(s.party || []).includes(n));
    if (s.mode || s.threat || s.goalCompleted || s.pendingCheck || waiting || (s.suggestedActions || []).length) return;
    await requestGM(action, s, undefined, false, undefined, false, true);
  }
  // The way out of a scene left with nothing to do (an error, a refused move, an empty reroll): its choices are asked for again.
  async function redrawChoices() {
    if (busy) return;
    const last = [...session.log].reverse().find(l => l.startsWith('플레이어: '))?.slice(6).trim() || '';
    await requestGM(last || '주변을 살핀다', session, undefined, false, undefined, false, true);
  }
  async function ignoreNpc(npc: string) {
    if (busy) return;
    const next: Session = { ...session, sceneNpcs: (session.sceneNpcs || []).filter(n => n !== npc), handledNpcs: [...(session.handledNpcs || []), npc], log: [...session.log, `시스템: ${npc}${josa(npc, '을')} 무시하고 지나쳤습니다.`] };
    setSession(next);
    await drawChoicesIfStuck(next, `${npc}${josa(npc, '을')} 지나친다.`);
  }
  async function startTalk(npc: string) {
    if (busy) return;
    const purpose = session.talkPurpose?.npc === npc ? session.talkPurpose.action : '';
    await openTalk(npc, purpose || `${npc}에게 다가가 말을 건다.`, { ...session, talkPurpose: undefined });
  }
  // The action that led here stays an action: the partner's first words are the talk writer's (the scene stops before they speak).
  async function openTalk(npc: string, action: string, base: Session) {
    const talk: Session = { ...base, mode: 'talk', talkEnded: undefined, talkAccept: undefined, talkNext: undefined, talkTask: undefined, talkChoices: undefined, talkNpc: npc, talkPurpose: { npc, action }, sceneNpcs: [...new Set([...(base.sceneNpcs || []), npc])].slice(-3), relationships: meetNpc(base, npc), handledNpcs: [...(base.handledNpcs || []).filter(n => n !== npc), npc], suggestedActions: [], lastCheck: null, log: [...base.log, `시스템: ${npc}${josa(npc, '와')} 대화를 시작했습니다.`, ...meetNotes(base, meetNpc(base, npc), npc)] };
    setSession(talk);
    await requestGM(action, talk);
  }
  async function sayToNpc(line: string) {
    const clean = line.trim(), npc = session.talkNpc;
    if (!clean || !npc || busy) return;
    setAction('');
    if (!choices.includes(clean)) typedFrom.current = latestSession.current;
    await sayLine(clean, npc, latestSession.current);
  }
  async function sayLine(clean: string, npc: string, session: Session) {
    // Talking trains charm, or the mind when the game has no charm stat.
    // Choice 2 is always the answer with terms: picked again and again, every next 2 opened "말씀드리겠습니다. 먼저 ~" (5th test).
    const next: Session = { ...train(session, [statLike(game, CHARM) || statLike(game, MIND)]), termsSaid: (session.suggestedActions || [])[1] === clean || undefined, suggestedActions: [], log: [...session.log, `대화-나: ${clean}`] };
    setSession(next);
    await requestGM(clean, next);
  }
  // Folds lines into one NPC's memory. Updates for the same NPC run one after another and start from
  // the newest note, so a talk and a story batch finishing together don't overwrite each other.
  function foldNpcMemory(from: Session, npc: string, lines: string[]) {
    const same = (cur: Session) => cur.gameId === from.gameId && cur.runId === from.runId;
    if (!lines.length) return;
    const run = (npcMemoryQueue.current[npc] || Promise.resolve()).then(async () => {
      try {
        const note = same(latestSession.current) ? latestSession.current.npcNotes?.[npc] || '' : '';
        const res = await fetch('/api/gm/npc-memory', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ npc, note, lines }) });
        const data = await res.json();
        if (res.ok && typeof data.note === 'string') {
          if (!same(latestSession.current)) return;
          setSession(cur => same(cur) ? { ...cur, npcNotes: { ...(cur.npcNotes || {}), [npc]: data.note } } : cur);
          latestSession.current = { ...latestSession.current, npcNotes: { ...(latestSession.current.npcNotes || {}), [npc]: data.note } };
        }
      } catch (e) { console.warn('NPC 기억 갱신 실패', e); }
    });
    npcMemoryQueue.current[npc] = run;
  }
  function rememberTalk(s: Session, npc: string) {
    const start = talkStartIndex(s.log, npc);
    foldNpcMemory(s, npc, start >= 0 ? s.log.slice(start + 1).filter(e => parseTalk(e)).map(historyLine) : []);
  }
  async function endTalk() {
    const npc = session.talkNpc;
    if (busy || !npc) return;
    // A talk that already finished: close it and let the scene move on, a short hand-off rather than a new scene.
    if (session.talkEnded) {
      const then = session.talkNext;
      // The action the talk settled is offered, not played: the player picks it (4차 2-5, auto-play spent turns unasked).
      // The writer's own ways on, as written (it puts the settled action as way 1); the settled text only when it wrote none.
      const ways = session.talkChoices?.length ? session.talkChoices : then ? [then] : [];
      // Agreed in the talk to come along: joins now for the job the talk settled, and leaves when it is done (dismissTemps).
      // The latest decision leads: the job the talk settled becomes the hidden task the writer and director work to.
      // Which goal leads after the talk is the writer's [목표:] (applied with the reply); the game no longer picks one (user 2026-12-01).
      const goalled: Session = then ? { ...session, task: { text: session.talkTask || then, at: session.log.length } } : session;
      // Everyone who agrees to come along (넬 too, user 2026-11-27) joins for the job the talk settled and leaves when it is done:
      // 넬 as 그림우드's guide used to take "그림우드 안내" instead and left on the way to the inn she had agreed to walk to (4차 T10·T17).
      const party = session.party || [];
      // The job is a goal on the list (the one the talk opened, else the one followed now), not the talk's own sentence: a sentence
      // stayed "open" only while it was the hidden task, so any later talk ended it (에드리아 left before the boss, Howard Lee 2026-12-05).
      const job = session.talkTask || then || '', goal = session.talkJoin ? questsOf(session).find(q => alikeQuest(q, job)) || currentGoalOf(session) || job : '';
      const joins = !!session.talkJoin && !party.includes(npc) && party.length < PARTY_LIMIT;
      if (goal && !joins && party.length >= PARTY_LIMIT) setNotice(`파티가 가득 차 ${npc}${josa(npc, '은')} 함께 가지 못합니다.`);
      const ended: Session = { ...goalled, talkJoin: undefined, talkTask: undefined, talkEnded: undefined, talkAccept: undefined, talkNext: undefined, talkChoices: undefined, mode: undefined, talkNpc: undefined, sceneNpcs: (session.sceneNpcs || []).filter(n => n !== npc), handledNpcs: [...new Set([...(session.handledNpcs || []), npc])], suggestedActions: ways, log: [...goalled.log, `시스템: ${npc}${josa(npc, '와')}의 대화가 끝났습니다.`] };
      const closed = joins ? joinTemp(ended, npc, goal) : ended;
      setSession(keepMemories(closed));
      void rememberTalk(session, npc);
      // The player picks the way on from the talk's choices, no extra scene; a talk that left none gets choices drawn (no scene played).
      if (!ways.length) await drawChoicesIfStuck(closed, `${npc}${josa(npc, '와')}의 대화를 마친다.`);
      return;
    }
    const next: Session = { ...session, mode: undefined, talkNpc: undefined, sceneNpcs: (session.sceneNpcs || []).filter(n => n !== npc), handledNpcs: [...new Set([...(session.handledNpcs || []), npc])], suggestedActions: [], log: [...session.log, `시스템: ${npc}${josa(npc, '와')}의 대화를 마쳤습니다.`] };
    setSession(next);
    void rememberTalk(session, npc);
    await requestGM(`${npc}${josa(npc, '와')}의 대화가 방금 끝났다. ${npc}의 대사를 다시 쓰거나 대화 내용을 요약하지 말고, 대화 직후 그 자리의 모습만 1~2문장으로 짧게 서술하라. 장소는 옮기지 말고, 다음에 할 일을 1번 선택지로 제시하라.`, next, undefined, false);
  }
  // How a fight with a person goes is the writer's tag (user 2026-12-01): [전투: 이름 | 겨루기] a bout (the loser at HP 1, no
  // feud), [전투: 이름 | 목숨] to the death, else a fight the loser survives at HP 1. Goodwill after it is the writer's [호감].
  async function startFight(npc: string, base: Session = session, ambush = false, how = '') {
    if (busy && !ambush) return;
    const lethal = how === '목숨', respect = how === '겨루기';
    const edge = fightEdge(game, base, npc);
    const next: Session = { ...base, hp: edge.hp, mode: 'combat', relationships: meetNpc(base, npc), combat: personFight({ lethal, respect, npc, openCut: edge.openCut, enemyHp: 0, enemyMaxHp: 0, enemyDc: 0, enemyDamage: 0, round: 0 }, base), handledNpcs: [...(base.handledNpcs || []), npc], clashed: { ...(base.clashed || {}), [npc]: playerActs(base) }, suggestedActions: [], lastCheck: null, log: [...base.log, ambush ? `시스템: ${npc}${josa(npc, '이')} 덤벼듭니다!` : respect ? `시스템: ${npc}${josa(npc, '와')} 실력을 겨룹니다.` : `시스템: ${npc}${josa(npc, '와')} 전투가 시작됐습니다.`, ...meetNotes(base, meetNpc(base, npc), npc), ...edge.log] };
    setSession(next);
    await requestGM(`${ambush ? `${npc}${josa(npc, '이')} 덤벼듭니다. 대화 없이 전투가 시작됩니다.` : `${npc}${josa(npc, '와')} ${respect ? '실력을 겨룹니다' : lethal ? '목숨을 걸고 싸웁니다' : '싸웁니다'}.`}${edge.note}`, next);
  }
  // The answer is all the player sees; the bar it was checked against stays hidden.
  function inviteToParty(npc: string) {
    // The button always answers (4차: a greyed button with its reason only on hover looked broken): why not, as a notice.
    if ((session.party || []).includes(npc) || partyResult) return;
    if (storyBusy) { setNotice('진행 중인 장면이 끝난 뒤 권유할 수 있습니다.'); return; }
    const blocked = inviteBlock(game, session, npc);
    if (blocked) { setNotice(blocked); return; }
    // Whether they come along is theirs to say in a talk (user 2026-12-01): the writer answers with [대화 끝: … | 함께]. A dice
    // roll on goodwill and fame used to decide it (넬 13%, 바레나 31% at '호의', 6th playtest).
    void openTalk(npc, `${npc}에게 파티에 들어와 동료로 함께 다니자고 권한다.`, latestSession.current);
  }
  // The player picks which open goal to go after now (user 2026-11-23).
  function focusQuest(quest: string) {
    if (busy) return;
    const s: Session = { ...session, focus: quest, focusAt: session.log.length };
    setSession(s);
    // The choices on screen were drawn for the old goal: new ones are drawn now (5th test: the button only vanished).
    if (s.mode || s.threat || s.pendingCheck || s.goalCompleted) return;
    const last = [...s.log].reverse().find(l => l.startsWith('플레이어: '))?.slice(6).trim() || '';
    void requestGM(last || '주변을 살핀다', s, undefined, false, undefined, false, true);
  }
  // Abandoning frees a slot; the GM sees it in the log and stops steering toward it.
  async function dropQuest(quest: string) {
    if (busy) return;
    if (!await confirmBox({ icon: <Flag size={30}/>, title: '이 목표를 포기할까요?', items: [quest], ok: '포기하기', tone: 'danger' })) return;
    setSession(s => dismissTemps({ ...s, quests: questsOf(s).filter(q => q !== quest), log: [...s.log, `시스템: 목표 포기 — ${quest}`] }));
  }
  // Drinks a healing potion: works in a fight too, where the next exchange starts from the healed HP.
  // Throws one copy away (the one at that place in the bag). A worn piece comes off, unless another copy is still there.
  function buyItem(name: string, info: ItemInfo, price: number) {
    if (busy || session.mode) { setNotice('지금은 살 수 없습니다.'); return; }
    setSession(s => buyFromShop(game, s, name, info, price) || s);
  }
  async function sellAllJunk() {
    if (busy || session.mode === 'combat') { setNotice('전투 중에는 팔 수 없습니다.'); return; }
    const junk = junkOf(game, session), gold = junk.reduce((t, n) => t + sellPrice(infoOf(n, session.itemInfo)), 0);
    if (!junk.length || !await confirmBox({ icon: <Coins size={30}/>, title: `안 쓰는 장비 ${junk.length}개를 팔까요?`, items: junk, ok: `+${gold.toLocaleString('ko-KR')}골드 받고 팔기`, tone: 'good' })) return;
    setSession(s => sellJunk(game, s));
  }
  async function discardItem(item: string, index: number) {
    if (busy || session.mode === 'combat') { setNotice('전투 중에는 아이템을 버릴 수 없습니다.'); return; }
    if (!await confirmBox({ icon: <Trash2 size={30}/>, title: `${item}${josa(item, '을')} 버릴까요?`, text: '버린 아이템은 되찾을 수 없습니다.', ok: '버리기', tone: 'danger' })) return;
    setSession(s => {
      const inventory = [...(s.inventory || [])], at = inventory[index] === item ? index : inventory.indexOf(item);
      if (at < 0) return s;
      inventory.splice(at, 1);
      const equipped = { ...(s.equipped || {}) };
      for (const slot of Object.keys(equipped) as (keyof Equipped)[]) if (equipped[slot] === item && !inventory.includes(item)) delete equipped[slot];
      const next = { ...s, inventory, equipped };
      return { ...next, hp: refitHp(game, s, next), log: [...s.log, `시스템: 버림 — ${item}`] };
    });
  }
  function useItem(item: string) {
    const share = healShareOf(item, infoOf(item, session.itemInfo));
    // Not while a reply is on its way: it is applied to the session as it was sent, so the drink was undone (audit 2026-11-23).
    if (!share || busy) return;
    setSession(s => {
      const idx = (s.inventory || []).indexOf(item), max = maxHpOf(game, s);
      if (idx < 0 || s.hp >= max) return s;
      const hp = Math.min(max, s.hp + Math.round(max * share)), inventory = [...(s.inventory || [])];
      inventory.splice(idx, 1);
      return { ...s, hp, inventory, log: [...s.log, `시스템: 사용 — ${item} · HP ${s.hp} → ${hp}`] };
    });
  }
  function toggleEquip(item: string) {
    if (busy || session.mode === 'combat') { setNotice('전투 중에는 장비를 바꿀 수 없습니다.'); return; }
    const info = infoOf(item, session.itemInfo);
    if (info.kind === 'item') return;
    const slot = info.kind;
    setSession(s => {
      const equipped = { ...(s.equipped || {}) };
      if (equipped[slot] === item) delete equipped[slot]; else equipped[slot] = item;
      const next = { ...s, equipped };
      return { ...next, hp: refitHp(game, s, next) };
    });
  }
  function leaveParty(npc: string) {
    if (busy || session.mode) return;
    setSession(s => ({ ...s, party: (s.party || []).filter(n => n !== npc), log: [...s.log, `시스템: ${npc}${josa(npc, '와')} 헤어졌습니다.`] }));
  }
  async function finishBattle() {
    const c = session.combat;
    if (busy || !c?.result) return;
    const ending = c.result === 'win' ? `${c.npc}${josa(c.npc, '을')} 쓰러뜨려 전투에서 이겼습니다.` : `${c.npc}에게 패배해 쓰러졌습니다.`;
    // Fighting trains strength (and agility for long fights).
    const fought = train(session, [statLike(game, gearOf(session.equipped, session.itemInfo).caster ? MIND : STRENGTH), ...(c.round > 6 ? [statLike(game, AGILITY)] : [])], 2);
    // A story fight won is a step done, a point the story turns on: the next save point (the goblins on the escort road left none).
    const ended: Session = { ...fought, recentFoes: [c.npc, ...(session.recentFoes || []).filter(n => n !== c.npc)].slice(0, 3), mode: undefined, combat: null, sceneNpcs: (session.sceneNpcs || []).filter(n => n !== c.npc), suggestedActions: [], log: [...session.log, `시스템: 전투 종료 — ${c.result === 'win' ? '승리' : '패배'}`] };
    const downed = c.result === 'lose' && !!c.lethal;
    if (downed && Math.random() < (REVIVE_CHANCES[session.revivals || 0] ?? REVIVE_CHANCES[REVIVE_CHANCES.length - 1])) {
      // Awakening: levels, full health, a blessed charm, and the same fight resumes against the foe as it stands.
      const from = session.level || 1, to = Math.min(MAX_LEVEL, from + AWAKEN_LEVELS);
      const grown = growStats(game, { ...session, level: to, xp: 0 }, to - from);
      const gift = BLESSING[defaultMapGenre(game)] || BLESSING.fantasy;
      const charm = (session.inventory || []).includes(gift.name) ? undefined : gift.name;
      const itemInfo = charm ? { ...(session.itemInfo || {}), [charm]: { grade: 4 as Grade, kind: 'accessory' as ItemKind, desc: gift.desc, skill: rollSkill('accessory', 4, gift.skill) } } : session.itemInfo;
      const equipped = charm && !session.equipped?.accessory ? { ...(session.equipped || {}), accessory: charm } : session.equipped;
      const risen: Session = { ...grown.session, revivals: (session.revivals || 0) + 1, itemInfo, equipped, inventory: charm ? [...(session.inventory || []), charm] : session.inventory };
      const hp = maxHpOf(game, risen);
      setSession({ ...risen, hp, combat: { ...c, result: undefined, shield: undefined, last: undefined },
        log: [...risen.log, `시스템: 쓰러지는 순간, 어딘가에서 신의 목소리가 울립니다 — "아직 끝이 아니다."`, `시스템: 각성! Lv.${from} → Lv.${to} · HP 완전 회복 (${hp})`, ...(grown.note ? [`시스템: ${grown.note}`] : []), ...(charm ? [`시스템: 획득 — [전설] ${charm}${equipped?.accessory === charm ? ' (장착)' : ''}`] : []), `시스템: ${c.npc}${josa(c.npc, '와')}의 전투가 다시 시작됩니다!`] });
      setAwakenBurst({ level: to, key: Date.now() });
      return;
    }
    // A win closes no goal by itself: the scene written from the battle result marks the beat and closes the goal ([단계 완료], [끝남]).
    // The final boss pays none: the ending shows the hero as it found them (user 2026-12-03).
    const fightXp = c.result === 'win' && c.npc !== finalBoss(game) ? battleXp(c.level ?? levelForTier(c.power || 3), ended.level || 1) : 0;
    const won = c.result === 'win' ? withXp(game, ended, fightXp, `${c.npc} 격파`) : { session: ended, levelsGained: 0 };
    if (won.levelsGained) setLevelBurst({ level: won.session.level || 1, key: Date.now() });
    // A bout won takes nothing from the one who lost it.
    const respected = c.result === 'win' && !!c.respect;
    // No death (user 2026-11-23): past the awakening, the hero goes back to the last save point (defeatCost).
    const cost = downed ? defeatCost(game, won.session) : undefined;
    // A bout won raises the loser's regard (RESPECT_WIN, a number; old finishBattle, G74).
    const regard = (s: Session): Session => !(c.result === 'win' && c.respect) ? s : { ...s, relationships: (s.relationships || []).map(r => r.name.trim() === c.npc.trim() ? { ...r, affection: clampAffection(r.affection + RESPECT_WIN) } : r), log: [...s.log, `시스템: ${c.npc} 호감도 +${RESPECT_WIN} (겨루기)`] };
    const next: Session = cost ? cost.session : regard(won.session);
    setSession(next);
    if (cost?.back) return; // turned back: the earlier scene and its choices are already there
    if (cost) { await requestGM(`전투 결과: ${c.npc}에게 패배해 쓰러졌다가 빈사 상태(HP 1)로 정신을 차렸습니다. 죽지는 않았습니다.${cost.lost ? ` 쓰러진 사이 ${cost.lost}${josa(cost.lost, '을')} 잃었습니다(게임이 이미 뺐음).` : ''} 쓰러져 있던 사이 무슨 일이 있었고 지금 어디서 어떤 처지인지 묘사하세요(${c.npc}${josa(c.npc, '이')} 어떻게 했는지는 당신이 정합니다). hpDelta는 0입니다.`, next); return; }
    if (c.result === 'lose') { await requestGM(`전투 결과: ${c.npc}${josa(c.npc, '와')}의 ${c.respect ? '실력 겨루기' : '싸움'}에서 져 빈사 상태(HP 1)로 쓰러졌습니다(게임이 이미 셈함). 그 뒤의 장면을 묘사하세요.`, next); return; }
    // What the foe leaves, handed out here and only narrated by the GM, the way a game does it: a beaten monster fades
    // away and leaves a drop where it fell (a piece from the gear table at its grade, else a healing potion); a person
    // leaves what they fought with.
    const genre = defaultMapGenre(game), lootGrade = gradeForTier(c.power || 3);
    const loot = c.result === 'win' && Math.random() < dropChance(c.power || 3) ? gearName(genre, randomGearKind(), lootGrade, n => (next.inventory || []).includes(n), Math.random, heroFits(game, next)) : undefined;
    const potion = POTIONS[genre] || POTIONS.fantasy;
    const prize = loot ? { name: loot.name, info: { grade: lootGrade, kind: loot.kind as ItemKind, desc: `${c.npc}${josa(c.npc, '을')} 쓰러뜨리고 얻은 전리품.` } } : (next.inventory || []).filter(n => n === potion.name).length < 2 && Math.random() < 0.5 ? { name: potion.name, info: { grade: 0 as Grade, kind: 'item' as ItemKind, desc: potion.desc } } : undefined;
    // No gear and no potion: a person's purse; a monster carries no coin (6th test: wolves and wyverns scattered coins), so it
    // leaves a part of itself worth the same at a shop (sold with the inventory clean-up).
    const worth = c.result === 'win' && !prize && !respected ? questStakes('small', c.level || 1).gold : 0;
    const part = worth && c.monster ? { name: trophyOf(genre, c.npc), info: { grade: 0 as Grade, kind: 'item' as ItemKind, desc: `${c.npc}${josa(c.npc, '을')} 쓰러뜨리고 얻은 것. 상점에 팔 수 있다.`, trophy: true, value: worth } } : undefined;
    const gold = part ? 0 : worth;
    // A bout takes nothing from the one who lost it.
    // The final boss falling is the ending: this turn writes it, and turn.ts closes the game on bossDown.
    const bossDown = c.result === 'win' && c.npc === finalBoss(game);
    const withPrize: Session = wearNew(game, { ...(respected ? next : prize ? { ...next, inventory: [...(next.inventory || []), prize.name], itemInfo: { ...(next.itemInfo || {}), [prize.name]: prize.info }, log: [...next.log, `시스템: 획득 — ${loot ? `[${GRADE_LABELS[lootGrade]}] ` : ''}${prize.name}`] } : part ? { ...next, inventory: [...(next.inventory || []), part.name], itemInfo: { ...(next.itemInfo || {}), [part.name]: part.info }, log: [...next.log, `시스템: 획득 — ${part.name} (판매가 ${worth.toLocaleString('ko-KR')}골드)`] } : gold ? { ...next, characterGold: (next.characterGold ?? startGold(game)) + gold, log: [...next.log, `시스템: 골드 +${gold} (보유 ${((next.characterGold ?? startGold(game)) + gold).toLocaleString('ko-KR')})`] } : next), ...(bossDown ? { bossDown: true } : {}), mode: undefined }, respected || !prize ? [] : [prize.name]);
    // Goals the win finishes close now, with their clear window, before the scene after the fight is written (user: clear the
    // moment it is done). Same reward path as any turn (applyReply, settle).
    // Settled without bossDown: requestGM writes nothing for a finished game, so closing it here left no ending scene
    // (6th playtest, 2026-12-01). The scene's own turn ends the game.
    const closed = c.result === 'win' ? applyReply(game, { ...withPrize, bossDown: undefined }, {}, '전투 결과:', { settle: true }) : undefined;
    const settledWin: Session = { ...(closed?.session || withPrize), ...(bossDown ? { bossDown: true } : {}) };
    if (closed?.questClear && !bossDown) { reportClearAgain(withPrize, closed.questClear.quests, '전투 정산'); setQuestClear(prev => mergeClear(prev, { ...closed.questClear!, key: Date.now() })); }
    else if (closed?.levelBurst) setLevelBurst({ level: closed.levelBurst, key: Date.now() });
    setSession(settledWin);
    const found = respected ? `${c.npc}${josa(c.npc, '와')}의 겨루기였습니다` : !prize ? (part ? `쓰러진 ${c.npc}에게서 ${part.name}${josa(part.name, '을')} 거두었습니다` : `${c.npc}${josa(c.npc, '이')} 지니고 있던 돈 ${gold}골드를 손에 넣었습니다`) : c.monster ? `쓰러진 ${c.npc} 곁에 ${prize.name}${josa(prize.name, '이')} 떨어져 있었습니다` : `${c.npc}${josa(c.npc, '이')} 지니고 있던 ${prize.name}${josa(prize.name, '을')} 손에 넣었습니다`;
    // Which prepared line this fight was (G48): the writer judges whether that line happened ([단계 완료]).
    const foughtLine = c.result === 'win' ? storyFights(game, session).find(f => f.foe === c.npc)?.then : '';
    await requestGM(`전투 결과: ${Math.max(0, c.round - 1)}합의 공방 끝에 ${ending} 입힌 피해 ${c.totalDealt || 0}, 받은 피해 ${c.totalTaken || 0}. 전투가 끝난 뒤의 장면을 묘사하세요. ${found}${respected ? '' : '(게임이 이미 줌)'}.${foughtLine ? ` 이 싸움은 목표의 준비된 줄 「${foughtLine}」에 있는 싸움이었습니다.` : ''}${bossDown ? ' 최종 보스가 쓰러졌으니 이 장면이 이야기의 결말입니다: 싸움 뒤 세상과 인물들이 어떻게 되었는지, story에 적힌 주인공의 바람이 어떻게 이루어졌는지까지 마무리하고 choices는 빈 배열로 두세요.' : ''}`, settledWin);
  }
  function interact() {
    if (busy) return;
    const map = (game.maps || []).find(m => m.id === session.mapId);
    const pin = map?.pins.find(p => p.id === session.pinId);
    if (!map || !pin) return;
    const key = `${map.id}:${pin.id}`;
    if (!pin.eventText || pin.eventTrigger !== 'interact') return;
    if (pin.eventOnce && (session.triggeredEvents || []).includes(key)) {
      setSession(s => ({ ...s, log: [...s.log, '시스템: 이미 완료한 이벤트입니다.'] })); return;
    }
    const next = { ...session, triggeredEvents: pin.eventOnce ? [...(session.triggeredEvents || []), key] : (session.triggeredEvents || []), log: [...session.log, `이벤트: ${pin.eventText}`] };
    setSession(next);
    void requestGM(`플레이어가 ${pin.name}에서 상호작용합니다. 설정된 이벤트를 진행하세요.`, next, { id: key, text: pin.eventText, trigger: 'interact' });
  }
  async function sendPlayerAction(message: string, debug = false) {
    const clean = message.trim();
    if (!clean || busy || session.pendingCheck) return;
    if (debug) setAction('');
    const picked = choices.includes(clean);
    // The screen shows unmet people by their look ("상회 대리인에게"), the readings (where it goes, who it talks to) are keyed by
    // the written choice ("오틸리에 마른에게"): the picked text found none and the move never happened (2026-11-27 test).
    const written = picked ? (session.suggestedActions || [])[choices.indexOf(clean)] : undefined;
    if (written && written !== clean) {
      const s0 = latestSession.current, alias = (m?: Record<string, string>) => m && written in m ? { ...m, [clean]: m[written] } : m;
      latestSession.current = { ...s0, choiceDest: alias(s0.choiceDest), choiceTalk: alias(s0.choiceTalk), choiceFight: alias(s0.choiceFight) };
    }
    // A typed action goes to the writer, which may turn it down, send it somewhere or open a fight (requestGM).
    if (!picked && !debug && !session.mode) { setAction(''); typedFrom.current = latestSession.current; }
    // What arrived while the director read the action (its notes, a memory summary) is kept: the rest reads the latest session,
    // not the one the click saw (audit 2026-11-23).
    await playAction(clean, debug, picked, latestSession.current);
  }
  async function playAction(clean: string, debug: boolean, picked: boolean, session: Session) {
    // Naming a dismissed NPC calls them back, so the encounter prompt can appear again.
    // Anyone the player already knows can be addressed; talking brings them on stage.
    const known = [...new Set([...(session.sceneNpcs || []), ...(session.relationships || []).map(p => p.name), ...(game.npcPortraits || []).map(n => n.name)])].filter(Boolean).sort((a, b) => b.length - a.length);
    // A picked choice that speaks to someone opens the talk too: left to the writer, "에드리아에게 지원을 요청한다" came back as
    // "에드리아가 바라봅니다" twice before a talk opened (2026-11-20).
    const read = session.choiceTalk && clean in session.choiceTalk ? session.choiceTalk[clean] : undefined;
    const addressed = !debug && read && known.includes(read) ? read : undefined;
    // "북문 초소로 돌아가 에드리아와 이야기한다": the move happens first, and the talk opens there, not where the player stood.
    if (addressed && !debug && routeOf(session, clean)) { setAction(''); await travel(clean, session, addressed); return; }
    // Someone dealt with at this spot (a talk just ended) is still here: handledNpcs empties on every move.
    const here = (n: string) => (session.sceneNpcs || []).includes(n) || (session.party || []).includes(n) || (session.handledNpcs || []).includes(n);
    if (addressed && here(addressed)) { setAction(''); await openTalk(addressed, clean, { ...session, log: [...session.log, `플레이어: ${clean}`] }); return; }
    if (!debug && await travel(clean, session)) return;
    const lastScene = [...session.log].reverse().find(e => e.startsWith('GM:')) || '';
    const foeRead = session.choiceFight && clean in session.choiceFight ? session.choiceFight[clean] : undefined;
    if (!debug && foeRead) {
      const [foeName, how = ''] = foeRead.split('|').map(x => x.trim()), genre = defaultMapGenre(game), beast = findFoe(genre, foeName) || foeInText(genre, foeName), opened = { ...session, suggestedActions: [], log: [...session.log, `플레이어: ${clean}`] };
      if (known.includes(foeName) && !(session.party || []).includes(foeName)) { setAction(''); await startFight(foeName, opened, false, how); return; }
      if (beast) { setAction(''); await startMonsterFight(beast, opened, '', undefined, false, true); return; }
    }
    // Naming someone takes them off the handled list, so they can be met again.
    const handledNpcs = (session.handledNpcs || []).filter(n => n !== read);
    // Now and then the hostile side gets in the way (dice, G55): in a dangerous place, after the first few actions, INTERFERE_GAP apart.
    const acts = playerActs(session);
    const interfere = !debug && isDangerous(defaultMapGenre(game), regionWhere(game, session)) && acts >= 4 && acts - (session.lastInterference || 0) >= INTERFERE_GAP && Math.random() < INTERFERE_CHANCE;
    const next: Session = { ...session, handledNpcs, typed: !picked && !debug, suggestedActions: [], lastCheck: null, ...(interfere ? { lastInterference: acts } : {}), log: [...session.log, `플레이어: ${debug ? '[테스트] ' : ''}${clean}`] };
    setSession(next);
    await requestGM(clean, next, undefined, true, undefined, debug, false, interfere);
  }
  function exportGame(g: Game) {
    const blob = new Blob([JSON.stringify(g, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = `${g.name.replace(/[^a-zA-Z0-9가-힣_-]/g, '_') || 'game'}.json`;
    document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function importGame(file?: File) {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || typeof data.name !== 'string' || !(typeof data.prompt === 'string' || (typeof data.world === 'string' && typeof data.rules === 'string' && typeof data.gm === 'string'))) throw Error('Invalid JSON');
      const imported: Game = { ...initial, ...data, profileDone: data.profileDone ?? true, promptDone: data.promptDone ?? !!data.promptDrafts, mapDone: data.mapDone ?? !!data.maps?.length, settingsDone: data.settingsDone ?? !!data.registrationDescription, id: makeId(), name: data.name.slice(0, 100), description: typeof data.description === 'string' ? data.description : '', size: Math.max(5, Math.min(11, Number(data.size) || 7)), hp: Math.max(1, Number(data.hp) || 100), cover: typeof data.cover === 'string' && data.cover.startsWith('data:image/') ? data.cover : '', prompt: String(data.prompt || [data.world, data.rules, data.gm].join('\n')).slice(0, PROMPT_LIMIT), mapImage: typeof data.mapImage === 'string' && data.mapImage.startsWith('data:image/') ? data.mapImage : '', maps: Array.isArray(data.maps) ? data.maps.filter((m: BoardMap) => m && typeof m.id === 'string' && typeof m.image === 'string').map((m: BoardMap) => ({ ...m, pins: Array.isArray(m.pins) ? m.pins : [], links: Array.isArray(m.links) ? m.links : [] })).slice(0, 30) : (typeof data.mapImage === 'string' && data.mapImage.startsWith('data:image/') ? [{ id: makeId(), name: '기존 맵', image: data.mapImage, pins: [] }] : []), assets: Array.isArray(data.assets) ? data.assets.filter((a: Asset) => a && typeof a.name === 'string').slice(0, 60) : [], imageRows: Array.isArray(data.imageRows) ? data.imageRows.filter((r: ImageRow) => r && typeof r.name === 'string') : [], imageColumns: Array.isArray(data.imageColumns) ? data.imageColumns.filter((c: ImageColumn) => c && typeof c.name === 'string') : [], imageCells: Array.isArray(data.imageCells) ? data.imageCells.filter((c: ImageCell) => c && typeof c.image === 'string') : [], created: Date.now(), registrationDescription: typeof data.registrationDescription === 'string' ? data.registrationDescription.slice(0, 2000) : '', genre: typeof data.genre === 'string' ? data.genre : 'RPG / 탐험', gameType: normalizeType(data), cooperation: COOPERATION.includes(data.cooperation) ? data.cooperation : '협동', progression: PROGRESSION.includes(data.progression) ? data.progression : '턴제', playTime: PLAY_TIMES.includes(data.playTime) ? data.playTime : '장기 캠페인', hashtags: Array.isArray(data.hashtags) ? data.hashtags.filter((x: unknown) => typeof x === 'string').slice(0, MAX_TAGS) : [], audience: typeof data.audience === 'string' ? data.audience : '전체 이용가', playMode: data.playMode === 'multi' ? 'multi' : 'single', minPlayers: Math.max(2, Math.min(6, Number(data.minPlayers) || 2)), maxPlayers: Math.max(2, Math.min(6, Number(data.maxPlayers) || 4)) };
      setGames(old => [...old, imported]); setSelected(imported.id); setTab('prompt'); setView('edit'); setNotice('게임을 가져왔습니다.');
    } catch { alert('올바른 게임 JSON 파일이 아닙니다.'); }
    if (fileRef.current) fileRef.current.value = '';
  }
  async function imageToData(file: File, maxWidth = 1200): Promise<string> {
    if (!file.type.startsWith('image/') || file.size > 12_000_000) throw new Error('12MB 이하 이미지 파일만 사용할 수 있습니다.');
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error('이미지를 읽을 수 없습니다.')); img.src = url; });
      const scale = Math.min(1, maxWidth / img.width);
      const canvas = document.createElement('canvas'); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('이미지 변환에 실패했습니다.');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/webp', .73);
    } finally { URL.revokeObjectURL(url); }
  }
  // Preserve animated GIF bytes: drawing onto a canvas would flatten animation to frame one.
  async function imageToDataPreservingGif(file: File, maxWidth: number): Promise<string> {
    const isGif = file.type === 'image/gif' || /\.gif$/i.test(file.name);
    if (!isGif) return imageToData(file, maxWidth);
    if (file.size > 12_000_000) throw new Error('GIF 파일은 최대 12MB까지 업로드할 수 있습니다.');
    const header = new Uint8Array(await file.slice(0, 6).arrayBuffer());
    const signature = String.fromCharCode(...header);
    if (signature !== 'GIF87a' && signature !== 'GIF89a') throw new Error('올바른 GIF 파일이 아닙니다.');
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('GIF를 읽지 못했습니다.'));
      reader.onerror = () => reject(new Error('GIF를 읽지 못했습니다.'));
      reader.readAsDataURL(file);
    });
  }
  async function uploadPlayerPortrait(file?: File) { if (!file) return; if (file.size > 12 * 1024 * 1024) { alert('플레이어 캐릭터 이미지는 최대 12MB까지 업로드할 수 있습니다.'); return; } try { update({ playerPortrait: await imageToDataPreservingGif(file, 900) }); } catch (e) { alert(String(e)); } }
  async function uploadPinBackground(mapId: string, pinId: string, file?: File) { if (!file) return; if (file.size > 12 * 1024 * 1024) { alert('배경 이미지는 최대 12MB까지 업로드할 수 있습니다.'); return; } try { const image = await imageToDataPreservingGif(file, 1280); const map = (game.maps || []).find(x => x.id === mapId); if (map) changeMap(mapId, { pins: map.pins.map(p => p.id === pinId ? { ...p, background: image } : p) }); } catch (e) { alert(String(e)); } }
  async function uploadCover(file?: File) { if (!file) return; if (file.size > 12 * 1024 * 1024) { alert('게임 표지 이미지는 최대 12MB까지 업로드할 수 있습니다.'); return; } try { update({ cover: await imageToDataPreservingGif(file, 720) }); } catch (e) { alert(String(e)); } }
  async function uploadMaps(files: FileList | null) {
    if (!files?.length) return;
    try {
      const added: BoardMap[] = [];
      for (const file of Array.from(files).slice(0, 1)) added.push({ id: makeId(), name: file.name.replace(/\.[^.]+$/, ''), image: await imageToData(file, 1400), pins: [], links: [] });
      update({ maps: [...(game.maps || []), ...added].slice(0, 30), mapImage: '' });
      setEditingMapId(added[0]?.id || null); setSelectedPinId(null);  setNotice(`${added.length}개 맵을 추가했습니다.`);
    } catch (e) { alert(String(e)); }
  }
  async function uploadPlayerMarker(file?:File) {
    if (!file) return;
    if (!['image/png','image/webp','image/gif'].includes(file.type)) {alert('PNG, WebP 또는 GIF 파일을 사용해 주세요.');return;}
    try {update({playerMarker:await imageToDataPreservingGif(file,256)});} catch(error) {alert(String(error));}
  }
  async function relabelMap(id: string, pins: MapPin[]) {
    // Labels are rendered as live map-marker overlays, not painted onto the image.
    // Recover the clean source for maps created by older versions.
    update({maps:(game.maps || []).map(m=>m.id===id ? {...m,image:m.baseImage || m.image,baseImage:undefined,pins} : m)});
  }
  function changeMap(id: string, patch: Partial<BoardMap>) {
    update({ maps: (game.maps || []).map(m => m.id === id ? { ...m, ...patch } : m) });
  }
  function removeMap(id: string) { if (!confirm('이 맵과 위치 핀을 삭제할까요?')) return; update({ maps: (game.maps || []).filter(m => m.id !== id) }); setEditingMapId(null); setSelectedPinId(null); }
  function handlePinClick(m: BoardMap, pin: MapPin) {
    setSelectedPinId(pin.id);
    setPinMode('select');
  }
  // Capture pointer on the stable canvas, not on a marker that re-renders as it moves.
  function pinDragStart(e: React.PointerEvent<HTMLButtonElement>, m: BoardMap, p: MapPin) {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    draggingPin.current = {mapId:m.id,pinId:p.id,startX:e.clientX,startY:e.clientY,moved:false};
    e.currentTarget.parentElement?.setPointerCapture(e.pointerId);
    setSelectedPinId(p.id);
  }
  function canvasPinMove(e: React.PointerEvent<HTMLDivElement>, m: BoardMap) {
    const drag = draggingPin.current;
    if (!drag || drag.mapId !== m.id) return;
    if (!drag.moved && Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY) < 4) return;
    drag.moved = true;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0,Math.min(100,(e.clientX-rect.left)/rect.width*100));
    const y = Math.max(0,Math.min(100,(e.clientY-rect.top)/rect.height*100));
    changeMap(m.id,{pins:m.pins.map(pin=>pin.id===drag.pinId?{...pin,x,y}:pin)});
  }
  function canvasPinEnd(e: React.PointerEvent<HTMLDivElement>, m: BoardMap) {
    const drag = draggingPin.current;
    if (!drag || drag.mapId!==m.id) return;
    draggingPin.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (!drag.moved) return;
    const rect=e.currentTarget.getBoundingClientRect();
    const x=Math.max(0,Math.min(100,(e.clientX-rect.left)/rect.width*100));
    const y=Math.max(0,Math.min(100,(e.clientY-rect.top)/rect.height*100));
    changeMap(m.id,{pins:m.pins.map(pin=>pin.id===drag.pinId?{...pin,x,y}:pin)});
    setNotice('장소 마커와 지도 이름표의 위치를 변경했습니다. 저장 버튼을 눌러 저장하세요.');
  }
  function mapClick(e: React.MouseEvent<HTMLDivElement>, m: BoardMap) {
    if (pinMode === 'select') return;
    if (pinMode === 'relocate') {
      const selected = m.pins.find(p => p.id === selectedPinId);
      if (!selected) { setNotice('먼저 위치를 수정할 장소를 선택하세요.'); return; }
      const rect = e.currentTarget.getBoundingClientRect();
      const x = Math.max(0, Math.min(100, (e.clientX - rect.left) / rect.width * 100));
      const y = Math.max(0, Math.min(100, (e.clientY - rect.top) / rect.height * 100));
      const pins = m.pins.map(p => p.id === selected.id ? {...p,x,y} : p);
      changeMap(m.id,{pins});
      setPinMode('select');

      setNotice(`${selected.name} 위치를 옮겼습니다. 이름표도 새 위치로 갱신됩니다.`);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, (e.clientX - rect.left) / rect.width * 100));
    const y = Math.max(0, Math.min(100, (e.clientY - rect.top) / rect.height * 100));
    const id = makeId(); const name = pinMode === 'start' ? '새 장소' : pinMode === 'exit' ? '다른 맵으로 이동' : pinMode === 'building' ? '새 건물' : '새 장소';
    changeMap(m.id, { pins: [...m.pins, { id, x, y, kind: pinMode === 'start' ? 'place' : pinMode, name }] }); if(!game.startPinId && !m.pins.length) update({startMapId:m.id,startPinId:id}); setSelectedPinId(id); setPinMode('select');
  }
  function addAsset(kind: Asset['kind']) { const a: Asset = { id: makeId(), name: kind === 'character' ? '새 캐릭터' : '새 몬스터', kind, description: '', image: '', x: 50, y: 50 }; update({ assets: [...(game.assets || []), a] }); }
  function changeAsset(id: string, patch: Partial<Asset>) { update({ assets: (game.assets || []).map(a => a.id === id ? { ...a, ...patch } : a) }); }
  async function uploadAsset(id: string, file?: File) { if (!file) return; try { changeAsset(id, { image: await imageToData(file, 480) }); } catch (e) { alert(String(e)); } }
  function placeAsset(id: string, x: number, y: number) { changeAsset(id, { x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) }); }
  function removeImageRow(id: string) {
    if (!confirm('분류와 해당 이미지들을 삭제할까요?')) return;
    update({ imageRows: (game.imageRows || []).filter(r => r.id !== id), imageCells: (game.imageCells || []).filter(c => c.rowId !== id) });
  }
  function removeImageColumn(id: string) {
    if (!confirm('상황과 해당 이미지들을 삭제할까요?')) return;
    update({ imageColumns: (game.imageColumns || []).filter(c => c.id !== id), imageCells: (game.imageCells || []).filter(c => c.columnId !== id) });
  }
  function setImageCell(rowId: string, columnId: string, image: string) {
    const cells = (game.imageCells || []).filter(c => !(c.rowId === rowId && c.columnId === columnId));
    update({ imageCells: image ? [...cells, { rowId, columnId, image }] : cells });
  }
  async function uploadImageCell(rowId: string, columnId: string, file?: File) {
    if (!file) return;
    try { setImageCell(rowId, columnId, await imageToData(file, 640)); }
    catch (e) { alert(String(e)); }
  }
  async function uploadNamedImages(files: FileList | null) {
    if (!files?.length) return;
    const rows = [...(game.imageRows || [])];
    const columns = [...(game.imageColumns || [])];
    const cells = [...(game.imageCells || [])];
    let added = 0; const invalid: string[] = [];
    for (const file of Array.from(files)) {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { invalid.push(file.name); continue; }
      const basename = file.name.replace(/\.[^.]+$/, '');
      const separator = basename.lastIndexOf('_');
      if (separator < 1 || separator === basename.length - 1) { invalid.push(file.name); continue; }
      const category = basename.slice(0, separator).trim();
      const situation = basename.slice(separator + 1).trim();
      if (!category || !situation) { invalid.push(file.name); continue; }
      let row = rows.find(r => r.name === category);
      if (!row) { row = { id: makeId(), name: category }; rows.push(row); }
      let col = columns.find(c => c.name === situation);
      if (!col) { col = { id: makeId(), name: situation }; columns.push(col); }
      try {
        const image = await imageToData(file, 640);
        const index = cells.findIndex(c => c.rowId === row!.id && c.columnId === col!.id);
        const cell = { rowId: row.id, columnId: col.id, image };
        if (index >= 0) cells[index] = cell; else cells.push(cell);
        added++;
      } catch { invalid.push(file.name); }
    }
    if (added) update({ imageRows: rows, imageColumns: columns, imageCells: cells });
    setNotice(`${added}장 등록 완료${invalid.length ? ` · ${invalid.length}장 제외 (분류_상황 파일명 확인)` : ''}`);
  }
  function changeNpc(id:string,patch:Partial<NpcPortrait>){update({npcPortraits:(game.npcPortraits||[]).map(n=>n.id===id?{...n,...patch}:n)});}
  async function uploadNpc(id:string,file?:File){if(!file)return;try{if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('PNG, JPG, WebP만 가능합니다.');changeNpc(id,{image:await imageToData(file,1024)});setNpcError('');}catch(e){setNpcError(String(e));}}
  // Finishing the prompt does what the map and NPC tabs used to: the genre overview map, a start spot, and NPC portraits.
  function completePrompt(){
    const genre=defaultMapGenre(game);
    const maps=(game.maps||[]).length?undefined:presetMaps(genre);
    update({promptDone:true,mapDone:true,assetsDone:true,...(maps?{maps,startMapId:maps[0].id,startPinId:maps[0].pins[0]?.id}:{})});
    setTab('settings');
    void extractNpcs();
  }
  async function extractNpcs(){setNpcBusy('extract');setNpcError('');try{const r=await fetch('/api/npc/extract',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:game.prompt,world:game.wizardWorld||game.world})});const d=await r.json();if(!r.ok)throw Error(d.error||'NPC 추출 실패');const existing=game.npcPortraits||[];const npcs:NpcPortrait[]=d.npcs.map((n:{name:string;description:string;appearance:string;gender?:"male"|"female"|"unknown";age?:string;faction?:string;visualIdentity?:string})=>{const old=existing.find(x=>x.name===n.name);const defaultPortrait=defaultNpcImage(game,n.name);return old?{...old,image:old.image||defaultPortrait,description:n.description,appearance:old.appearance||n.appearance,gender:old.gender&&old.gender!=="unknown"?old.gender:n.gender||"unknown",age:old.age||n.age||"",faction:old.faction||n.faction||"",visualIdentity:old.visualIdentity||n.visualIdentity||""}:{id:makeId(),name:n.name,image:defaultPortrait,description:n.description,appearance:n.appearance,gender:n.gender||"unknown",age:n.age||"",faction:n.faction||"",visualIdentity:n.visualIdentity||""};});update({npcPortraits:[...npcs,...existing.filter(x=>!npcs.some(n=>n.name===x.name))]});setNotice(`NPC ${npcs.length}명과 기본 이미지를 자동으로 연결했습니다.`);}catch(e){const message=e instanceof Error?e.message:String(e);setNpcError(message);setNotice(`NPC 이미지 자동 연결 실패: ${message}`);}finally{setNpcBusy('');}}
  async function generateNpc(id:string){const npc=(game.npcPortraits||[]).find(n=>n.id===id);if(!npc)return;if(!npc.gender||npc.gender==="unknown"){setNpcError(`${npc.name}의 성별을 먼저 남성 또는 여성으로 지정해 주세요.`);return;}setNpcBusy(id);setNpcError('');try{const reference=(game.npcPortraits||[]).find(n=>n.image&&n.id!==id)?.image;const r=await fetch('/api/npc/image',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:npc.name,description:npc.description,appearance:npc.appearance,gender:npc.gender||"unknown",age:npc.age||"",faction:npc.faction||"",visualIdentity:npc.visualIdentity||"",world:game.wizardWorld||game.world,style:game.npcStyle||'',reference})});const d=await r.json();if(!r.ok)throw Error(d.error||'이미지 생성 실패');changeNpc(id,{image:d.image});setNotice(`${npc.name} 이미지 생성 완료`);}catch(e){setNpcError(e instanceof Error?e.message:String(e));}finally{setNpcBusy('');}}
  const currentTab = tabs.findIndex(t => t.id === tab);

  return <div className="appShell">
    <header className="topbar">
      <button className="logo" onClick={() => setView('library')}><span className="logoMark"><Dices size={22} /></span> CRPG <strong>STUDIO</strong></button>
      <nav className="mainNav"><button className={view === 'library' ? 'navActive' : ''} onClick={() => setView('library')}><FolderOpen size={17} /> {publicBeta ? '게임 목록' : '내 게임'}</button>{!publicBeta && <><button className={view === 'edit' ? 'navActive' : ''} onClick={() => setView('edit')}><BookOpen size={17} /> 제작 스튜디오</button><button className={view === 'play' ? 'navActive' : ''} onClick={() => start(game)}><Play size={17} /> 테스트 플레이</button></>}</nav>
      {view === 'play' && <div className="playHeading"><div><button className="textBack" onClick={() => { if (publicBeta) { setView('library'); return; } setView('edit'); setTab('prompt'); }}><ArrowLeft size={16} /> {publicBeta ? '게임 목록으로' : '스튜디오로 돌아가기'}</button><h1>{game.name}</h1></div><button className="btn" onClick={newGame} disabled={busy}><RotateCcw size={16} /> 새로하기</button></div>}
      <div className="topRight">{publicBeta && betaTurns?.signedIn && (<><span className={`betaTurns${betaTurns.left <= 10 ? ' low' : ''}`} title="베타 체험으로 진행할 수 있는 전체 남은 턴">남은 턴 <b>{betaTurns.left}</b>/{betaTurns.total}</span></>)}{publicBeta ? <><button className="btn" onClick={() => setFeedbackOpen(true)}><MessageCircle size={16} /> 의견 보내기</button>{betaTurns?.signedIn && <button className="btn" onClick={() => { if (window.confirm('로그아웃할까요? 진행 상황은 계정에 저장되어 있어 다시 로그인하면 이어서 할 수 있습니다.')) void fetch('/api/beta/auth/logout', { method: 'POST' }).finally(() => window.location.reload()); }}>로그아웃</button>}</> : <><span className="localTag"><span className="onlineDot" /> LOCAL</span><button className="btn primary" onClick={create}><Plus size={16} /> 새 게임</button></>}</div>
    </header>
    {/* Public beta: play starts once signed in (Kakao or Google); seats are the accounts. */}
    {publicBeta && betaTurns && !betaTurns.signedIn && <div className="loginGate"><div className="loginCard">
      <div className="loginHero"><span className="loginMark"><Dices size={30} /></span><span className="loginEyebrow">OPEN BETA</span></div>
      <div className="loginBody">
      <h2>CRPG <strong>STUDIO</strong></h2>
      <p>AI 게임 마스터가 이끄는 판타지 모험.<br />로그인하면 바로 시작할 수 있어요.</p>
      <div className="loginPerks"><span>가입 즉시 <b>500턴</b></span><span>진행 자동 저장</span></div>
      {betaTurns.full ? <p className="loginNote">이번 베타 테스트는 참가 인원이 모두 찼습니다. 관심 가져 주셔서 감사합니다!</p> : <><a className="kakaoLogin" href="/api/beta/auth/kakao"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#000" d="M12 3C6.48 3 2 6.58 2 11c0 2.83 1.84 5.32 4.62 6.73l-.94 3.44c-.08.3.26.54.52.37l4.1-2.72c.55.07 1.12.11 1.7.11 5.52 0 10-3.58 10-8S17.52 3 12 3z" /></svg>카카오로 시작하기</a><a className="googleLogin" href="/api/beta/auth/google"><svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.91c1.7-1.57 2.69-3.87 2.69-6.62z" /><path fill="#34A853" d="M9 18c2.43 0 4.47-.81 5.96-2.18l-2.91-2.26c-.81.54-1.84.86-3.05.86-2.34 0-4.33-1.58-5.04-3.71H.96v2.33A9 9 0 0 0 9 18z" /><path fill="#FBBC05" d="M3.96 10.71A5.41 5.41 0 0 1 3.68 9c0-.59.1-1.17.28-1.71V4.96H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.04l3-2.33z" /><path fill="#EA4335" d="M9 3.58c1.32 0 2.51.45 3.35 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.96l3 2.33C4.67 5.16 6.66 3.58 9 3.58z" /></svg>구글로 시작하기</a></>}
      {loginError && <p className="loginNote">{loginError}</p>}
    </div></div></div>}

    {/* Until saves/games.json arrives the list still holds the built-in placeholder (잊혀진 던전), which the beta showed as a game. */}
    {view === 'library' && !ready && <main className="libraryPage loadingPage" aria-busy="true" aria-live="polite"><section className="loadingHero"><div className="loadingRune"><span className="loadingRing" /><span className="loadingRing two" /><span className="loadingDie"><Dices size={44} /></span></div><div className="loadingEyebrow">CRPG STUDIO</div><h1>모험을 준비하는 중</h1><p className="loadingLines"><span>지도를 펼치는 중…</span><span>주사위를 굴리는 중…</span><span>인물들을 불러 모으는 중…</span><span>이야기를 엮는 중…</span></p><div className="loadingBar"><span /></div></section><div className="gameGrid">{[0, 1, 2, 3].map(i => <div className="gameCard skeletonCard" key={i} style={{ animationDelay: `${i * 0.12}s` }}><div className="gameCover" /><div className="gameInfo"><i /><i /><i /></div></div>)}</div></main>}
    {view === 'library' && ready && <main className="libraryPage"><div className="pageHeading"><div><div className="eyebrow">{publicBeta ? 'OPEN BETA' : 'YOUR GAME LIBRARY'}</div><h1>{publicBeta ? 'CRPG 베타 테스트' : '내가 만든 CRPG'}</h1><p>{publicBeta ? '게임을 골라 플레이해 보세요. 진행은 이 브라우저에 자동 저장되고, 의견은 오른쪽 위 버튼으로 보내 주세요.' : '프롬프트로 나만의 CRPG를 만들고 보드에서 플레이하세요.'}</p></div>{!publicBeta && <button className="btn primary" onClick={create}><Plus size={17} /> 새 게임 제작</button>}</div><div className="libraryToolbar"><h2>{publicBeta ? '게임' : '내 게임'} <span>{games.length}</span></h2>{!publicBeta && <><button className="btn" onClick={() => fileRef.current?.click()}><Upload size={16} /> JSON 가져오기</button><input ref={fileRef} hidden type="file" accept=".json,application/json" onChange={e => importGame(e.target.files?.[0])} /></>}</div>{publicBeta && !games.length && <p className="tip">지금 플레이할 수 있는 게임을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.</p>}<div className="gameGrid">{games.map(g => <article className="gameCard" key={g.id}><div className="gameCover">{g.cover ? <img src={g.cover} alt={`${g.name} 표지`} /> : <div className="coverFallback"><Dices size={52} /><span>YOUR ADVENTURE AWAITS</span></div>}<span className="coverChip">CRPG · {g.playMode === 'multi' ? `${g.minPlayers || 2}~${g.maxPlayers || 4}인` : '싱글'}</span></div><div className="gameInfo"><h3>{g.name}</h3><p>{g.description || '게임 소개가 없습니다.'}</p><div className="gameActions"><button className="btn primary" onClick={() => start(g)}><Play size={15} /> 플레이</button>{!publicBeta && <><button className="btn" onClick={() => { setSelected(g.id); setTab('prompt'); setView('edit'); }}><Settings2 size={15} /> 편집</button><button className="iconButton" title="JSON 다운로드" onClick={() => exportGame(g)}><Download size={17} /></button><button className="iconButton dangerIcon" title="삭제" onClick={() => remove(g)}><Trash2 size={17} /></button><label className="betaToggle" title="끄면 베타 테스트 게임 목록에서 숨깁니다"><input type="checkbox" checked={!g.betaHidden} onChange={() => toggleBeta(g)} /> 베타 공개</label></>}</div></div></article>)}{!publicBeta && <button className="createCard" onClick={create}><span className="createIcon"><Plus size={28} /></span><strong>새 게임 만들기</strong><small>나만의 세계를 만들어 보세요</small></button>}</div></main>}
    {(turnsOutPreview || publicBeta && betaTurns?.signedIn && betaTurns.total > 0 && betaTurns.left === 0) && !turnsOutClosed && <TurnsOut total={betaTurns?.total || 500} onFeedback={() => { setTurnsOutClosed(true); setFeedbackOpen(true); }} onClose={() => setTurnsOutClosed(true)}/>}
    {/* Once the ending is written; 엔딩 보기 opens the ending scene (the last one the writer wrote, so a reloaded save shows it too). */}
    {(clearPreview || view === 'play' && session.goalCompleted && !busy) && !clearClosed && <GameClear game={game.name || ''} boss={finalBoss(game) || ''} level={session.level || 1} acts={turnsPlayed(session)} gold={session.characterGold ?? 0} onFeedback={publicBeta ? () => { setClearClosed(true); setFeedbackOpen(true); } : undefined} onClose={() => { setClearClosed(true); const items = groupLog(session.log), at = items.map(it => it.kind === 'entry' && /^GM:/.test(it.entry)).lastIndexOf(true); if (at >= 0) { setFreshFrom(at); setReadDone(''); setVnPage(0); } }}/>}
    {view === 'play' && session.goalCompleted && clearClosed && !busy && vnPages.length === 0 && (() => { const last = groupLog(session.log).filter(it => it.kind === 'entry' && /^GM:/.test(it.entry)).at(-1); const epilogue = last && last.kind === 'entry' ? toPages(last.entry.replace(/^GM:\s*/, '')).at(-1)?.text : undefined; return <EndingScreen game={game} session={session} epilogue={epilogue} onNew={newGame} onLeave={() => { if (publicBeta) { setView('library'); return; } setView('edit'); setTab('prompt'); }} leaveLabel={publicBeta ? '게임 목록으로' : '스튜디오로 돌아가기'} onFeedback={publicBeta ? () => setFeedbackOpen(true) : undefined}/>; })()}
    {care && <div className="battleResultBackdrop" role="alertdialog" aria-modal="true" aria-labelledby="care-title"><div className="battleResultModal"><h2 id="care-title">잠시 게임을 멈췄습니다</h2><p>힘든 마음을 이야기해 주셔서 고맙습니다. 혼자 견디지 않으셨으면 좋겠습니다.</p><p>지금 위험하다면 <b>119</b>, 이야기할 곳이 필요하면 자살예방 상담전화 <b>109</b>(24시간)에 연락해 주세요.</p><button type="button" className="btn primary" autoFocus onClick={() => setCare(false)}>게임으로 돌아가기</button></div></div>}
    {ask && <ConfirmBox ask={ask} onAnswer={yes => { setAsk(null); ask.done(yes); }}/>}
    {lost && <div className="battleResultBackdrop" role="alertdialog" aria-modal="true" aria-labelledby="lost-title"><div className="battleResultModal lose"><span className="battleResultIcon"><RotateCcw size={28} className="spinSlow"/></span><h2 id="lost-title">서버와 연결이 끊겼습니다</h2><p>진행을 멈춰 두었습니다. 방금 행동은 아직 반영되지 않았고 턴도 쓰지 않았습니다.</p><p>서버가 돌아오면 자동으로 이어서 진행합니다.</p></div></div>}
    {feedbackOpen && <FeedbackDialog gameId={view === 'play' ? game.id : ''} snapshot={view === 'play' ? { level: session.level || 1, goal: shownGoal, log: session.log.slice(-15) } : undefined} onClose={() => setFeedbackOpen(false)} />}

    {view === 'edit' && !publicBeta && <main className="studioPage"><div className="studioHeading"><button className="backButton" onClick={() => setView('library')}><ArrowLeft size={18} /></button><div><h1>게임 제작</h1><p>변경사항은 저장 버튼을 눌러야 보관됩니다.</p></div><div className="studioActions"><span className="saved">{hasUnsavedChanges ? "저장되지 않은 변경사항" : saveStatus === "saved" ? "저장 완료" : "변경사항 없음"}</span><button className="btn primary" type="button" onClick={()=>void saveGames()} disabled={!ready || saving || !hasUnsavedChanges}><Check size={16} /> {saving ? "저장 중..." : "저장"}</button><button className="btn" onClick={() => exportGame(game)}><Download size={16} /> JSON 백업</button><button className="btn dark" onClick={() => start(game)}><Play size={16} /> 테스트 플레이</button></div></div><div className="studioTabs">{tabs.filter(t => t.id === 'prompt' || ((t.id === 'settings' || t.id === 'map') && game.promptDone) || (t.id === 'register' && game.settingsDone)).map(t => <button key={t.id} className={tab === t.id ? 'tabActive' : ''} onClick={() => setTab(t.id)}>{t.label}</button>)}</div><div className="studioColumns"><section className="editPanel"><div className="sectionHeading"><h2>{tabs[currentTab].label}</h2><p>{tab === 'prompt' ? '게임 유형부터 선택해 프롬프트를 완성하세요. 맵과 NPC 이미지는 자동으로 준비됩니다.' : tab === 'map' ? '맵에 장소·건물을 배치하고 각 위치의 이벤트를 설정하세요.' : tab === 'assets' ? '프롬프트의 NPC를 불러와 통일된 화풍으로 이미지를 만들거나 직접 업로드하세요.' : tab === 'settings' ? '게임 프로필과 게임 화면·캐릭터 정보를 구성하세요.' : '보드게임 유형, 플레이 방식, 예상 시간과 해시태그를 설정하세요.'}</p></div>{tab === 'prompt' && <div className="fields"><PromptBuilder game={game} update={update} busy={draftBusy} setBusy={setDraftBusy} error={draftError} setError={setDraftError} onMap={completePrompt}/><div className="tip">프롬프트는 AI GM에게 전달됩니다. 위치 이동은 맵 핀으로 처리하고 D20은 별도 코드로 처리되며, 프롬프트에 적은 모든 규칙이 자동 구현되는 것은 아닙니다.</div></div>}
{tab === 'assets' && <div className="fields npcEditor"><h3>NPC 관리</h3><p className="assetHelp">NPC 정보를 불러오고 기존 이미지를 관리하거나 직접 업로드할 수 있습니다.</p><p className="assetHelp">기존 NPC 이미지와 직접 업로드한 이미지는 게임 본문 및 관계도에서 계속 사용됩니다.</p><button type="button" className="btn primary" disabled={!!npcBusy||!game.prompt?.trim()} onClick={()=>void extractNpcs()}><Sparkles size={16}/>{npcBusy==='extract'?'NPC 분석 중...':'프롬프트에서 NPC 불러오기'}</button><div className="npcPortraitGrid">{(game.npcPortraits||[]).map(n=><div key={n.id} className="npcPortraitCard"><div className="npcPortraitThumb">{n.image?<img src={n.image} alt={n.name}/>:<ImageIcon size={40}/>}</div><div className="npcPortraitInfo"><strong>{n.name}</strong><small>{n.description}</small><label className="field">성별 <select value={n.gender||"unknown"} onChange={e=>changeNpc(n.id,{gender:e.target.value as "male"|"female"|"unknown"})}><option value="unknown">미설정 · 생성 전 확인</option><option value="male">남성</option><option value="female">여성</option></select></label><label className="field">나이 <input value={n.age||""} onChange={e=>changeNpc(n.id,{age:e.target.value})} placeholder="예: 22세"/></label><label className="field">소속/직책 <input value={n.faction||""} onChange={e=>changeNpc(n.id,{faction:e.target.value})} placeholder="예: 화산파 제자"/></label><label className="field">외형 고정 특징 <textarea rows={2} value={n.visualIdentity||""} onChange={e=>changeNpc(n.id,{visualIdentity:e.target.value})} placeholder="머리색, 눈색, 고유 장식, 무기 등 유지할 특징"/></label><label className="field">외형 설명<textarea rows={3} value={n.appearance} onChange={e=>changeNpc(n.id,{appearance:e.target.value})}/></label><div className="npcPortraitActions"><label className="btn npcUpload"><Upload size={15}/> 직접 업로드<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{void uploadNpc(n.id,e.target.files?.[0]);e.target.value='';}}/></label></div></div></div>)}</div>{!(game.npcPortraits||[]).length&&<p className="assetHelp">NPC가 없습니다. 위의 '프롬프트에서 NPC 불러오기'를 눌러 주세요.</p>}{npcError&&<p className="mapGenerationError" role="alert">{npcError}</p>}<div className="mapCompletion"><p>NPC 이미지가 준비되면 게임 본문과 관계도에서 같은 이미지를 사용합니다. 관계도에는 실제로 만난 NPC만 표시됩니다.</p><button type="button" className="btn primary" onClick={()=>{update({assetsDone:true});setTab('settings');}}>NPC 이미지 완료 · 게임 설정으로 이동 <ChevronRight size={16}/></button></div></div>}
{tab === 'map' && <div className="fields mapEditor">
  {(() => { const maps = game.maps || []; const hasMap = maps.length > 0; const startMap = maps.find(m => m.id === game.startMapId); const startPin = startMap?.pins.find(p => p.id === game.startPinId && p.kind !== 'exit'); const hasStart = !!startPin; const totalPlaces = maps.reduce((n,m)=>n+m.pins.filter(p=>p.kind !== 'exit').length,0); const hasPlaces = totalPlaces > 0; const mapReady = hasMap && hasPlaces && hasStart; return <div className="mapWorkflowStatus" aria-label="맵 제작 진행 상태"><h3>맵 제작 진행 현황</h3><p className="assetHelp">필수 작업을 완료하면 페이지 맨 아래에 다음 단계 버튼이 표시됩니다.</p><div className="mapWorkflowProgress"><span style={{width:`${(Number(hasMap)+Number(hasPlaces&&hasStart))/2*100}%`}}/></div><div className="mapWorkflowItem"><strong>{hasMap?'✓':'○'} 1. 맵 이미지 준비</strong><span>{hasMap?'완료':'작업 필요'} · 기본 제공 또는 이미지 업로드</span></div><div className="mapWorkflowItem"><strong>{hasPlaces&&hasStart?'✓':'○'} 2. 장소 및 시작 위치 지정</strong><span>{hasPlaces&&hasStart?'완료':!hasPlaces?'장소를 1개 이상 추가하세요':'시작 장소를 지정하세요'}</span></div></div>; })()}
  <section className="mapStepSection mapStepImage"><div className="mapStepHeader"><span className="mapStepNumber">01</span><div><h3>1단계 · 맵 이미지 준비 및 선택</h3><p>장르 전체 지도 1장이 기본으로 제공됩니다. 그대로 쓰거나 직접 이미지를 업로드하세요.</p></div><span className="mapStepState">{(game.maps||[]).length>0?"✓ 맵 준비 완료":"맵 필요"}</span></div>

<div className="mapMarkerPanel"><div><strong>플레이어 위치 마커</strong><p className="assetHelp">권장: 투명 배경 PNG 또는 애니메이션 GIF, 256×256px. 맵에서 현재 위치에 표시됩니다. 캐릭터 초상화와 별도로 관리합니다.</p></div><label className="mapUpload"><Upload size={16}/> 마커 이미지 등록<input type="file" accept="image/png,image/webp,image/gif,.gif" onChange={e => {void uploadPlayerMarker(e.target.files?.[0]);e.target.value='';}}/></label><img className="mapMarkerSample" src={playerMarkerSrc(game)} alt="플레이어 마커 미리보기"/><button type="button" className="btn" onClick={()=>update({playerMarker:''})} disabled={!game.playerMarker}>기본 마커로 복원</button></div>
  <label className="mapUpload"><Upload size={20}/> 맵 이미지 업로드<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { void uploadMaps(e.target.files); e.target.value = ''; }} /></label>
  <div className="mapSelectionArea"><div className="mapSelectionHeading"><strong>작업할 맵 선택</strong><span>{(game.maps||[]).length}개 등록됨 · 카드를 클릭해 편집 맵을 바꾸세요</span></div><div className="mapSelectionGrid">{(game.maps||[]).map(m=>{const selected=((game.maps||[]).some(x=>x.id===editingMapId)?editingMapId:game.maps?.[0]?.id)===m.id;return <button type="button" key={m.id} className={`mapSelectionCard ${selected?'mapSelectionActive':''}`} aria-pressed={selected} onClick={()=>{setEditingMapId(m.id);setSelectedPinId(null);}}><span className="mapSelectionThumb"><img src={m.image} alt="" loading="lazy"/></span><span className="mapSelectionInfo"><strong>{m.name}</strong><small>{m.pins.filter(p=>p.kind!=='exit').length}개 장소 {game.startMapId===m.id?'· 시작 맵':''}</small></span><span className="mapSelectionCheck">{selected?'✓ 선택됨':'선택'}</span></button>})}{!(game.maps||[]).length&&<div className="mapSelectionEmpty">등록된 맵이 없습니다. 기본 맵을 추가하거나 이미지를 업로드하세요.</div>}</div></div></section><section className="mapStepSection mapStepLocations"><div className="mapStepHeader"><span className="mapStepNumber">02</span><div><h3>2단계 · 장소 및 이벤트 설정</h3><p>선택한 맵의 장소를 분석하거나 직접 추가하고, 시작 장소와 이벤트를 설정하세요.</p></div><span className="mapStepState">{(game.maps||[]).some(x=>x.id===game.startMapId&&x.pins.some(p=>p.id===game.startPinId&&p.kind!=='exit'))?'✓ 시작 위치 완료':'장소 설정 필요'}</span></div>
  {(() => { const m = (game.maps || []).find(x => x.id === editingMapId) || (game.maps || [])[0]; if (!m) return <div className="mapStepEmpty">먼저 1단계에서 기본 맵을 불러오거나 이미지를 업로드해 주세요. 맵을 선택하면 장소·이벤트 편집 도구가 표시됩니다.</div>;
    const pin = m.pins.find(p => p.id === selectedPinId);
    return <>
      <div className="startPlaceSummary"><span className="startPlaceSummaryIcon">★</span><div><strong>게임 시작 위치</strong><span>{(game.maps||[]).find(x=>x.id===game.startMapId)?.pins.find(p=>p.id===game.startPinId)?.name || '아직 지정되지 않았습니다'}</span></div></div><div className="worldStartRow"><button type="button" className={`btn ${game.startMapId === m.id ? "primary" : ""}`} onClick={() => update({startMapId:m.id,startPinId:(m.pins.find(p=>p.id===game.startPinId)||m.pins[0])?.id})}>{game.startMapId === m.id ? "✓ 게임 시작 맵" : "이 맵을 게임 시작 맵으로"}</button><span className="assetHelp">순서와 무관하게 시작할 맵만 지정합니다.</span></div><label className="field">맵 이름<input value={m.name} onChange={e => changeMap(m.id, { name: e.target.value })}/></label>
      {(() => { const missing = missingDefaultPins(m); return missing.length ? <div className="mapMissingPins"><span>기본 장소 중 <strong>{missing.map(p => p.name).join(', ')}</strong>이(가) 이 맵에 없습니다. 없으면 그곳으로 이동할 수 없습니다.</span><button type="button" className="btn primary" onClick={() => changeMap(m.id, { pins: [...m.pins, ...missing.map(p => ({ ...p, id: makeId() }))] })}><Plus size={14}/> 빠진 장소 {missing.length}곳 다시 넣기</button></div> : null; })()}
      <div className="mapPinToolbar"><span>맵 클릭 시</span>{([['select','선택'],['relocate','선택 장소 위치 수정'],['place','장소'],['building','건물'],['exit','포탈·출입구']] as const).map(([v,label]) => <button key={v} type="button" className={`btn ${pinMode === v ? 'primary' : ''}`} onClick={() => { setPinMode(v); }}>{label}</button>)}</div>
      <p className="assetHelp">{'장소 마크를 마우스로 잡아 실제 건물 위로 끌어 놓으세요. 장소 간 이동은 지도 좌표를 기준으로 자동 판단합니다.'}</p><div className="pinCanvas" onClick={e => {if (draggingPin.current?.moved) return; mapClick(e,m);}} onPointerMove={e=>canvasPinMove(e,m)} onPointerUp={e=>canvasPinEnd(e,m)} onPointerCancel={e=>{draggingPin.current=null; if(e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);}}><img src={m.image} alt={m.name} draggable={false}/>{m.pins.map((p,i) => <button key={p.id} type="button" className={`pinMarker ${p.kind} ${selectedPinId === p.id ? 'pinSelected' : ''} ${game.startMapId===m.id && game.startPinId===p.id ? 'pinGameStart' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%` }} title={`${game.startMapId===m.id && game.startPinId===p.id ? '★ 게임 시작 위치 · ' : ''}${i+1}. ${p.name} — 드래그하여 위치 변경`} onPointerDown={e=>pinDragStart(e,m,p)} onClick={e => { e.stopPropagation(); handlePinClick(m,p); }}>{game.startMapId===m.id && game.startPinId===p.id ? '★' : i+1}</button>)}{m.pins.map(p=><span key={`label-${p.id}`} className={`mapPlaceLabel ${game.startMapId===m.id && game.startPinId===p.id ? 'mapStartPlaceLabel' : ''}`} style={{left:`${p.x}%`,top:`${p.y}%`}}>{game.startMapId===m.id && game.startPinId===p.id ? `★ 시작 위치 · ${p.name}` : p.name}</span>)}</div>
      <p className="assetHelp">장소·건물·포탈을 선택하고 맵을 클릭하세요. 처음 추가한 장소가 기본 시작 위치이며 장소를 선택해 변경할 수 있습니다. 장소나 건물을 선택하면 이벤트 내용을 입력할 수 있습니다.</p>
      <p className="assetHelp">장소 간 연결은 자동 처리됩니다. 가까운 곳은 바로 이동하고 먼 곳은 여러 장면을 거쳐 이동합니다. 포탈·출입구는 기존 설정을 사용합니다.</p>
      {pin && <div className="pinDetails"><h3>선택한 위치</h3><label className="field">위치 이름<input value={pin.name} onChange={e => changeMap(m.id, { pins: m.pins.map(p => p.id === pin.id ? { ...p, name: e.target.value } : p) })} onBlur={()=>{}}/></label>
      <label className="field">위치 설명<textarea rows={2} value={pin.description || ''} placeholder="AI GM이 참고할 장소·건물 설명" onChange={e => changeMap(m.id,{pins:m.pins.map(p=>p.id===pin.id?{...p,description:e.target.value}:p)})}/></label>
      {pin.kind !== 'exit' && <div className="field">장소 배경 이미지 <small>플레이 화면 가운데에 표시됩니다 · 없으면 장르 기본 이미지</small>{pin.background && <img className="pinBackgroundPreview" src={pin.background} alt={`${pin.name} 배경`}/>}<div className="uploadBox"><ImageIcon size={20} /><span>{pin.background ? '배경 이미지 바꾸기' : '배경 이미지 선택'}</span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif,.gif" onChange={e => { void uploadPinBackground(m.id, pin.id, e.target.files?.[0]); e.target.value = ''; }} /></div>{pin.background && <button type="button" className="btn pinBackgroundRemove" onClick={() => changeMap(m.id, { pins: m.pins.map(p => p.id === pin.id ? { ...p, background: undefined } : p) })}><Trash2 size={15}/> 배경 지우기</button>}</div>}
      {pin.kind !== 'exit' && <button className={`btn ${game.startMapId===m.id && game.startPinId===pin.id?'primary':''}`} type="button" onClick={()=>update({startMapId:m.id,startPinId:pin.id})}>{game.startMapId===m.id && game.startPinId===pin.id ? '★ 현재 게임 시작 위치' : '이 장소를 게임 시작 위치로 지정'}</button>}
      {(pin.kind === 'place' || pin.kind === 'building') && <><label className="field">이 장소·건물에서 발생하는 이벤트<textarea rows={3} value={pin.eventText || ''} placeholder="예: 대장간에 들어오면 대장장이가 무기 거래를 제안한다." onChange={e=>changeMap(m.id,{pins:m.pins.map(p=>p.id===pin.id?{...p,eventText:e.target.value}:p)})}/></label><label className="field">이벤트 발동<select value={pin.eventTrigger || 'enter'} onChange={e=>changeMap(m.id,{pins:m.pins.map(p=>p.id===pin.id?{...p,eventTrigger:e.target.value as 'enter'|'interact'}:p)})}><option value="enter">도착할 때</option><option value="interact">상호작용할 때</option></select></label><label className="worldCheck"><input type="checkbox" checked={!!pin.eventOnce} onChange={e=>changeMap(m.id,{pins:m.pins.map(p=>p.id===pin.id?{...p,eventOnce:e.target.checked}:p)})}/>이벤트 한 번만 발생</label></>}
      {pin.kind === 'exit' && <><label className="field">연결할 맵<select value={pin.targetMapId || ''} onChange={e => changeMap(m.id, { pins: m.pins.map(p => p.id === pin.id ? { ...p, targetMapId: e.target.value, targetPinId: '' } : p) })}><option value="">연결하지 않음</option>{(game.maps || []).filter(x => x.id !== m.id).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>{pin.targetMapId && <label className="field">도착 위치<select value={pin.targetPinId || ''} onChange={e => changeMap(m.id, { pins: m.pins.map(p => p.id === pin.id ? { ...p, targetPinId: e.target.value } : p) })}><option value="">해당 맵의 첫 번째 장소</option>{(game.maps || []).find(x => x.id === pin.targetMapId)?.pins.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}</>}
      {pin.kind === 'exit' && <><label className="worldCheck"><input type="checkbox" checked={pin.bidirectional !== false} onChange={e=>changeMap(m.id,{pins:m.pins.map(p=>p.id===pin.id?{...p,bidirectional:e.target.checked}:p)})}/>양방향 이동 허용 (역방향 출입구는 별도로 연결 필요)</label><label className="field">필요 아이템 (선택)<input value={pin.requiredItem || ''} placeholder="예: 고대 열쇠" onChange={e=>changeMap(m.id,{pins:m.pins.map(p=>p.id===pin.id?{...p,requiredItem:e.target.value}:p)})}/></label><label className="field">필요 퀘스트 플래그 (선택)<input value={pin.requiredFlag || ''} placeholder="예: 성문 개방" onChange={e=>changeMap(m.id,{pins:m.pins.map(p=>p.id===pin.id?{...p,requiredFlag:e.target.value}:p)})}/></label></>}
      <button className="btn" type="button" onClick={() => { changeMap(m.id, { pins: m.pins.filter(p => p.id !== pin.id), links: (m.links || []).filter(l => l.from !== pin.id && l.to !== pin.id) }); setSelectedPinId(null);  }}><Trash2 size={15}/> 위치 삭제</button></div>}
      <div className="mapEditorFooter"><span>위치 {m.pins.length}개 · 출구 {m.pins.filter(p => p.kind === 'exit').length}개</span><button className="btn" type="button" onClick={() => removeMap(m.id)}><Trash2 size={15}/> 이 맵 삭제</button></div>
    </>; })()}
  </section>
  {(() => { const maps = game.maps || []; const start = maps.find(m=>m.id===game.startMapId)?.pins.find(p=>p.id===game.startPinId && p.kind !== 'exit'); return maps.length > 0 && !!start ? <div className="mapCompletion"><p>✓ 맵과 시작 장소가 준비되었습니다. 선택 사항인 장소 이벤트를 확인한 뒤 다음 단계로 이동하세요.</p><button type="button" className="btn primary" onClick={()=>{const latestMaps=game.maps||[];if(!latestMaps.length || !latestMaps.find(m=>m.id===game.startMapId)?.pins.some(p=>p.id===game.startPinId&&p.kind!=='exit'))return;update({mapDone:true});setTab('assets');}}>맵 관리 완료 · NPC 이미지로 이동 <ChevronRight size={16}/></button></div> : null; })()}
  <div className="tip">맵 이미지는 플레이 화면의 미니맵으로 쓰입니다. 미니맵은 장소를 확인하는 용도이고, 플레이어는 행동 선택지나 직접 입력으로 장소 이름을 말해 이동하며, 장소마다 올린 배경 이미지가 화면 가운데에 표시됩니다. 싱글플레이에서는 장소 도착 이벤트·상호작용·1회 제한·포탈 조건이 적용되며 AI GM에게 자동 전달됩니다.</div>
</div>}
{tab === 'settings' && <div className="fields">
  <div className="modeSection"><h3>게임 프로필</h3><p className="assetHelp">라이브러리와 등록 화면에 보이는 게임의 첫인상입니다.</p><label className="field">게임 표지 이미지 <small>권장 비율 2:3, PNG·JPG·WebP·움직이는 GIF (최대 12MB)</small><div className="uploadBox"><ImageIcon size={20} /><span>표지 이미지 선택</span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif,.gif" onChange={e => uploadCover(e.target.files?.[0])} /></div></label><label className="field">게임 이름 <span className="required">*</span><input maxLength={60} value={game.name} onChange={e => update({ name: e.target.value })} placeholder="게임 이름을 입력하세요" /></label><label className="field">한 줄 소개 <span className="required">*</span><textarea rows={3} maxLength={200} value={game.description} onChange={e => update({ description: e.target.value })} placeholder="어떤 게임인지 소개해 주세요" /></label></div>


  <div className="modeSection"><h3>플레이 방식</h3><p className="assetHelp">게임을 만들 때 싱글 또는 멀티플레이를 지정합니다.</p>
    <div className="modeChoices">
      <button type="button" className={`modeChoice ${game.playMode !== 'multi' ? 'modeSelected' : ''}`} onClick={() => update({ playMode: 'single' })}><strong>싱글플레이</strong><small>혼자서 AI GM과 플레이</small></button>
      <button type="button" className={`modeChoice ${game.playMode === 'multi' ? 'modeSelected' : ''}`} onClick={() => update({ playMode: 'multi' })}><strong>멀티플레이</strong><small>2~6인 협동 게임 설정</small></button>
    </div>
    {game.playMode === 'multi' && <><div className="playerLimits"><label className="field">최소 인원<select value={game.minPlayers || 2} onChange={e => { const n = Number(e.target.value); update({ minPlayers: n, maxPlayers: Math.max(n, game.maxPlayers || 4) }); }}>{[2,3,4,5,6].map(n => <option key={n} value={n}>{n}명</option>)}</select></label><label className="field">최대 인원<select value={game.maxPlayers || 4} onChange={e => { const n = Number(e.target.value); update({ maxPlayers: n, minPlayers: Math.min(n, game.minPlayers || 2) }); }}>{[2,3,4,5,6].map(n => <option key={n} value={n}>{n}명</option>)}</select></label></div><div className="tip">멀티플레이 설정은 저장되지만 실제 방 생성·초대·실시간 동기화 서버는 아직 구현되지 않았습니다. 현재 테스트 플레이는 싱글 방식으로 실행됩니다.</div></>}
  </div>
  <div className="modeSection"><h3>게임 화면 HUD</h3><p className="assetHelp">플레이 화면에 표시할 정보를 선택하세요. 오른쪽에서 바로 확인할 수 있습니다.</p>
    <label className="hudToggle"><input type="checkbox" checked={game.showHpBar !== false} onChange={e => update({ showHpBar: e.target.checked })}/> 체력바 (HP) 표시</label>
    <label className="hudToggle"><input type="checkbox" checked={game.showEquipment !== false} onChange={e => update({ showEquipment: e.target.checked })}/> 인벤토리 표시</label>
    <label className="hudToggle"><input type="checkbox" checked={game.showDice !== false} onChange={e => update({ showDice: e.target.checked })}/> 필요한 판정에서만 주사위 표시</label>
  </div>
  <div className="modeSection playerPortraitEditor"><h3>플레이어 캐릭터</h3><p className="assetHelp">대화와 전투 화면, 플레이어 정보창에 나오는 주인공 이미지입니다. 배경을 지운 PNG(입상)를 권장합니다. 올리지 않으면 장르 기본 캐릭터가 나옵니다.</p>
    <div className="playerPortraitRow"><div className="playerPortraitPreview"><img src={playerPortraitSrc(game)} alt="플레이어 캐릭터 미리보기"/></div><div className="playerPortraitActions"><label className="uploadBox"><ImageIcon size={20} /><span>{game.playerPortrait ? '이미지 바꾸기' : '이미지 선택'}</span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif,.gif" onChange={e => { void uploadPlayerPortrait(e.target.files?.[0]); e.target.value = ''; }} /></label>{game.playerPortrait && <button type="button" className="btn" onClick={() => update({ playerPortrait: undefined })}><Trash2 size={15}/> 기본 캐릭터로 되돌리기</button>}</div></div>
  </div>
  <div className="modeSection characterEditor"><h3>캐릭터 · 정보창 설정</h3><p className="assetHelp">게임별로 정보창 구성과 스탯을 지정합니다. 장비와 소지품은 인벤토리에서 함께 관리합니다. 저장 후 플레이 보드 아래에 반영됩니다.</p>
    <label className="field">게임 유형 프리셋<select value={(game.characterConfig || defaultCharacterConfig()).preset} onChange={e=>update({characterConfig:applyCharacterPreset(game.characterConfig || defaultCharacterConfig(),e.target.value)})}><option value="fantasy">판타지</option><option value="custom">직접 설정</option></select></label>
    <div className="characterSectionToggles">{([['character','캐릭터 기본 정보'],['stats','능력치'],['inventory','인벤토리'],['status','상태 효과'],['relationships','관계도']] as const).map(([key,label])=><label className="hudToggle" key={key}><input type="checkbox" checked={(game.characterConfig || defaultCharacterConfig()).sections[key] !== false} onChange={e=>{const c=game.characterConfig || defaultCharacterConfig();update({characterConfig:{...c,sections:{...c.sections,[key]:e.target.checked}}});}}/>{label}</label>)}</div>
    <div className="characterEditorGrid">{([['initialName','시작 이름'],['initialJob','시작 직업'],['initialRace','시작 종족']] as const).map(([key,label])=><label className="field" key={key}>{label}<input value={(game.characterConfig || defaultCharacterConfig())[key]} onChange={e=>update({characterConfig:{...(game.characterConfig || defaultCharacterConfig()),[key]:e.target.value}})}/></label>)}<label className="field">시작 레벨<input type="number" min="1" value={(game.characterConfig || defaultCharacterConfig()).initialLevel} onChange={e=>update({characterConfig:{...(game.characterConfig || defaultCharacterConfig()),initialLevel:Math.max(1,Number(e.target.value)||1)}})}/></label><label className="field">시작 골드<input type="number" min="0" value={(game.characterConfig || defaultCharacterConfig()).initialGold} onChange={e=>update({characterConfig:{...(game.characterConfig || defaultCharacterConfig()),initialGold:Math.max(0,Number(e.target.value)||0)}})}/></label></div>
    <h4>능력치 · 스탯 항목</h4><div className="characterFieldList">{(game.characterConfig || defaultCharacterConfig()).fields.map(f=><div className="characterFieldEditor" key={f.id}><input aria-label="스탯 이름" value={f.name} onChange={e=>{const c=game.characterConfig || defaultCharacterConfig();update({characterConfig:{...c,preset:'custom',fields:c.fields.map(x=>x.id===f.id?{...x,name:e.target.value}:x)}});}}/><select aria-label="값 종류" value={f.kind} onChange={e=>{const c=game.characterConfig || defaultCharacterConfig();update({characterConfig:{...c,preset:'custom',fields:c.fields.map(x=>x.id===f.id?{...x,kind:e.target.value as InfoField['kind']}:x)}});}}><option value="number">숫자</option><option value="text">텍스트</option><option value="gauge">게이지</option></select><input aria-label="초기치" title="초기치" placeholder="초기치" value={f.initial} onChange={e=>{const c=game.characterConfig || defaultCharacterConfig();update({characterConfig:{...c,preset:'custom',fields:c.fields.map(x=>x.id===f.id?{...x,initial:e.target.value}:x)}});}}/>{(f.kind==='gauge'||f.kind==='number')&&<input aria-label="최대치" title="최대치" placeholder="최대치" type="number" min="1" value={f.max ?? ''} onChange={e=>{const c=game.characterConfig || defaultCharacterConfig();update({characterConfig:{...c,preset:'custom',fields:c.fields.map(x=>x.id===f.id?{...x,max:e.target.value===''?undefined:Math.max(1,Number(e.target.value)||1)}:x)}});}}/>}<label className="characterFieldVisible"><input type="checkbox" checked={f.visible} onChange={e=>{const c=game.characterConfig || defaultCharacterConfig();update({characterConfig:{...c,fields:c.fields.map(x=>x.id===f.id?{...x,visible:e.target.checked}:x)}});}}/> 표시</label><button className="btn" type="button" title="스탯 삭제" onClick={()=>{const c=game.characterConfig || defaultCharacterConfig();update({characterConfig:{...c,preset:'custom',fields:c.fields.filter(x=>x.id!==f.id)}});}}><Trash2 size={14}/></button></div>)}</div>
    <button className="btn" type="button" onClick={()=>{const c=game.characterConfig || defaultCharacterConfig();update({characterConfig:{...c,preset:'custom',fields:[...c.fields,{id:makeId(),name:'새 스탯',kind:'number',initial:'0',visible:true}]}});}}><Plus size={15}/> 스탯 추가</button>
    <p className="assetHelp">스탯 초기값은 새 플레이에서 적용됩니다. 기존 플레이 기록의 값은 유지되며 새 항목은 기본값으로 표시됩니다.</p>
  </div>
  <div className="tip">HUD 설정은 테스트 플레이 화면에도 반영됩니다.</div><button type="button" className="btn primary" disabled={!game.name.trim()||!game.description.trim()} onClick={()=>{update({settingsDone:true,profileDone:true});setTab('register');}}>게임 설정 완료 · 등록으로 이동 <ChevronRight size={16}/></button>
</div>}
{tab === 'register' && <div className="fields registerFields">
  <div className="tip">게임 상세 설명과 해시태그를 직접 입력하거나, 아래 버튼을 눌러 AI 초안을 생성할 수 있습니다. AI 생성은 자동으로 실행되지 않습니다.</div>
  <button type="button" className="btn" disabled={registrationBusy||!game.prompt?.trim()} onClick={()=>void generateRegistration(game)}><Sparkles size={16}/>{registrationBusy?'등록 소개 작성 중...':'AI로 등록 정보 자동 채우기'}</button>
  {registrationError&&<p role="alert" className="tip">{registrationError}</p>}
  <label className="field">게임 상세 설명 <span className="required">*</span><textarea rows={9} maxLength={2000} value={game.registrationDescription || ''} onChange={e => update({ registrationDescription: e.target.value })} placeholder="게임의 세계관, 주요 특징, 플레이 방법을 자세히 소개해 주세요." /></label>
  <div className="counter">{(game.registrationDescription || '').length.toLocaleString()} / 2,000자</div>
  <label className="field">게임 유형 <span className="required">*</span><select value={normalizeType(game)} onChange={e => update({ gameType: e.target.value, genre: e.target.value })}>{GAME_TYPES.map(t => <option key={t} value={t}>{t}</option>)}</select></label>
  <label className="field">협력 방식<select value={game.cooperation || '협동'} onChange={e => update({ cooperation: e.target.value })}>{COOPERATION.map(t => <option key={t} value={t}>{t}</option>)}</select></label>
  <label className="field">진행 방식<select value={game.progression || '턴제'} onChange={e => update({ progression: e.target.value })}>{PROGRESSION.map(t => <option key={t} value={t}>{t}</option>)}</select></label>
  <label className="field">예상 플레이 시간<select value={game.playTime || '장기 캠페인'} onChange={e => update({ playTime: e.target.value })}>{PLAY_TIMES.map(t => <option key={t} value={t}>{t}</option>)}</select></label>
  <div className="tip">게임 유형과 진행 방식은 검색·추천용 분류입니다. 실제 전투·턴·승리 규칙은 게임 프롬프트와 별도 게임 로직에서 구현해야 합니다.</div>
  <label className="field">이용 대상<select value={game.audience || '전체 이용가'} onChange={e => update({ audience: e.target.value })}>{['전체 이용가','청소년 이용가','성인 대상'].map(a => <option key={a} value={a}>{a}</option>)}</select></label>
  <div className="field"><strong>해시태그 <small>최대 {MAX_TAGS}개</small></strong><div className="registerTags">{(game.hashtags || []).map(tag => <button key={tag} type="button" className="registerTag" title="태그 삭제" onClick={() => update({ hashtags: (game.hashtags || []).filter(t => t !== tag) })}>#{tag} ×</button>)}</div><div className="tagEntry"><input maxLength={30} value={newTag} onChange={e => setNewTag(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); const tag = newTag.trim().replace(/^#+/, ''); if (tag && !(game.hashtags || []).includes(tag) && (game.hashtags || []).length < MAX_TAGS) update({ hashtags: [...(game.hashtags || []), tag] }); setNewTag(''); } }} placeholder="태그 입력 후 Enter (예: 로그라이크)"/><button type="button" className="btn" disabled={!newTag.trim() || (game.hashtags || []).length >= MAX_TAGS} onClick={() => { const tag = newTag.trim().replace(/^#+/, ''); if (tag && !(game.hashtags || []).includes(tag)) update({ hashtags: [...(game.hashtags || []), tag] }); setNewTag(''); }}><Plus size={15}/> 추가</button></div></div>
  <div className="tip">등록 정보도 상단 저장 버튼을 눌러야 보관되며 JSON 백업에도 포함됩니다. 실제 온라인 게시 기능은 아직 없습니다.</div>
</div>}
</section><aside className="previewPanel">
  <div className="previewTop"><h2>{tab === 'prompt' ? '프롬프트 미리보기' : tab === 'map' ? '맵 미리보기' : tab === 'settings' ? '게임 설정 미리보기' : '등록 정보 미리보기'}</h2><span>실시간 반영</span></div>
  {tab === 'settings' && <><div className="previewCover">{game.cover ? <img src={game.cover} alt="게임 표지" /> : <div className="previewFallback"><Dices size={65}/><span>CRPG</span></div>}</div><h3>{game.name || '게임 제목'}</h3><p>{game.description || '게임 소개를 입력해 주세요.'}</p><div className="previewTags"><span>CRPG</span><span>{game.playMode === 'multi' ? `멀티 ${game.minPlayers || 2}~${game.maxPlayers || 4}명` : '싱글'}</span></div></>}
  {tab === 'prompt' && <><div className="previewTags"><span>CRPG GM 프롬프트 · 실시간 조합</span><span>{(game.compressedPrompt || buildDraftPrompt(game.promptDrafts || {},game.customPromptSections || [],game.removedPromptSections || []) || game.prompt || '').length.toLocaleString()}자 · 최대 7,000자</span></div><div className="promptPreview">{game.compressedPrompt || buildDraftPrompt(game.promptDrafts || {},game.customPromptSections || [],game.removedPromptSections || []) || game.prompt?.trim() || '왼쪽에서 AI 초안을 선택하거나 커스텀 내용을 작성하면 이곳에 즉시 표시됩니다.'}</div><div className="tip">왼쪽에서 선택하거나 작성한 내용은 미리보기에 즉시 반영됩니다. 상단 저장 버튼을 눌러 보관하세요. 원본 규칙은 보존되며 최종 압축본을 따로 만들 수 있습니다.</div></>}
  {tab === 'assets' && <div className="npcRightHelp"><h3>NPC 이미지 연결</h3><p>프롬프트 → NPC 목록 → AI 생성 / 업로드 → 게임 본문과 관계도</p><p>NPC의 고유 ID와 이름을 유지하며, 게임에서 처음 만난 인물만 관계도에 나타납니다.</p><p>AI 생성에는 OpenAI 이미지 API 비용이 발생할 수 있습니다. 버튼을 누른 인물만 생성합니다.</p><strong>등록 {(game.npcPortraits||[]).length}명 · 이미지 {(game.npcPortraits||[]).filter(n=>n.image).length}장</strong></div>}
  {tab === 'settings' && <div className="liveGamePreview">
    <div className="livePreviewTitle"><span>▶ 실제 게임 화면 구성 미리보기</span><small>{game.playMode === 'multi' ? `멀티 ${game.minPlayers || 2}~${game.maxPlayers || 4}인` : '싱글플레이'}</small></div>
    <section className="characterConfigPreview" aria-label="캐릭터 정보창 실시간 미리보기">
      <div className="characterConfigPreviewHeading"><strong>캐릭터 정보창 · 실시간 미리보기</strong><small>능력치 · 인벤토리 · 상태 · 관계도 탭을 눌러 확인하세요</small></div>
      <CharacterPanel game={game} session={makeSession(game)} portrait={playerBaseImage}/>
      {!(game.characterConfig || defaultCharacterConfig()).sections.character && !Object.values((game.characterConfig || defaultCharacterConfig()).sections).some(Boolean) && <p className="characterConfigPreviewEmpty">모든 정보창 항목이 꺼져 있습니다. 왼쪽 설정에서 표시할 항목을 선택하세요.</p>}
      <p className="characterConfigPreviewHint">설정 변경 즉시 반영됩니다. 미리보기에는 초기값과 시작 장비가 표시되며 실제 플레이 기록은 변경되지 않습니다.</p>
    </section>
  </div>}
  {tab === 'register' && <div className="registrationPreview"><div className="registrationCover">{game.cover ? <img src={game.cover} alt="게임 표지"/> : <div className="previewFallback"><Dices size={52}/><span>CRPG</span></div>}</div><h3>{game.name || '게임 제목'}</h3><p>{game.registrationDescription || '왼쪽에서 게임 상세 설명을 입력해 주세요.'}</p><div className="previewTags"><span>{normalizeType(game)}</span><span>{game.cooperation || '협동'}</span><span>{game.progression || '턴제'}</span><span>{game.playTime || '장기 캠페인'}</span><span>{game.playMode === 'multi' ? `${game.minPlayers || 2}~${game.maxPlayers || 4}인` : '싱글'}</span><span>{game.audience || '전체 이용가'}</span></div><div className="registerTags">{(game.hashtags || []).map(t => <span className="registerTag" key={t}>#{t}</span>)}</div><div className="tip">등록 미리보기 · 로컬 저장 전용</div></div>}
</aside></div></main>}

    {view === 'play' && <main className="playPage">{(() => {
  const maps = game.maps || [];
  const m = maps.find(x => x.id === session.mapId) || maps[0];
  const here = m?.pins.find(p => p.id === session.pinId);
  const reachable = m && here ? reachablePins(m, here).map(p => p.id) : [];
  const infoFresh = infoSeen ? Object.entries(infoMarks(session)).filter(([k, v]) => infoSeen[k] !== v).map(([k]) => k) : [];
  const encounterNpc = !session.mode && !session.threat ? (session.sceneNpcs || []).find(n => !(session.handledNpcs || []).includes(n) && !(session.party || []).includes(n)) : undefined;
  // Only someone hostile can be fought from here; anyone can be talked to or passed by.
  // Whom to fight is the player's pick, whatever the goodwill (G9): the 싸우기 button was shown only at -60 or below.
  // The map waits while someone stands in front of the player (talk / fight / ignore first) and while a scene is still being read:
  // leaving then left the person's talk purpose and first-meeting cut-in behind.
  // No travel before the story's first scene: the director's place sketches aren't ready yet, and an early trip to 변경백가 영지
  // got the prologue's recruiting queue written into it (user, 2026-11-12).
  const opening = !session.log.some(l => l.startsWith('GM:'));
  const locked = busy || !!session.pendingCheck || session.goalCompleted === true || !!session.threat || !!session.mode || !!encounterNpc || vnPages.length > 0 || opening;
  const background = placeBackground(game, here);
  const introNpc = reading ? undefined : [session.mode === 'talk' ? session.talkNpc : undefined, session.pendingCheck ? undefined : encounterNpc].find(n => n && !(session.metNpcs || []).includes(n));
  const wipeKey = `${session.mapId}|${session.pinId}|${session.mode || ''}`;
  const placeName = session.scenePlace || here?.name || '';
  // The shop opens only in a big city (레븐홀트·사레타·아스테라), anywhere inside it.
  const shopCity = [here?.name || '', cityOfPlace(defaultMapGenre(game), placeName) || ''].find(n => (DEFAULT_MAP_NAMES[defaultMapGenre(game)] || []).slice(1).includes(n)) || '';
  // In a shop city with the final boss's way open and the hero under the 권장 전투력, the 상점 button flashes (user 2026-12-04: 합류하고
  // 상점 버튼이 눌러 달라는 느낌으로 번쩍, 모바일 게임 느낌으로). Worked out once per hero state (bossShort runs the fight).
  const shopHint = !!shopCity && !shopOpen && !session.mode && bossOpen(game, session) && shopHintOf(JSON.stringify([game.id, session.level, session.equipped, session.party, session.companions, (session.delivered || []).length, session.characterValues]), () => bossShort(game, session));
  // A heading that only rewords the place (북문 초소 → 북문 초소 망루) is not a move. Ref written in render: same inputs give the same result, so a double render is safe.
  const last = moved.current;
  const mapNow = session.mapId || '', pinNow = session.pinId || '';
  if (last.map !== mapNow || last.pin !== pinNow || last.place !== placeName) {
    const sceneMoved = !session.mode && !!last.place && !!placeName && !last.place.includes(placeName) && !placeName.includes(last.place);
    const kind = !last.map ? '' : last.map !== mapNow ? 'map' : last.pin !== pinNow ? 'place' : sceneMoved ? 'scene' : '';
    moved.current = { map: mapNow, pin: pinNow, place: placeName, kind: kind || last.kind, seq: last.seq + (kind ? 1 : 0) };
  }
  const move = moved.current;
  const npcs = (session.sceneNpcs || []).map(name => ({ name, image: npcImage(game, name, session.activeImageKey) }));
  const interactKey = m && here ? `${m.id}:${here.id}` : '';
  // The map (and its button) is there only while the player can move.
  const showMap = mapOpen && !!m && !locked;
  const interactable = !!here && here.eventTrigger === 'interact' && !!here.eventText?.trim() && !(here.eventOnce && (session.triggeredEvents || []).includes(interactKey));
  return <div className={phonePlay ? 'playBoard' : 'playBoard phoneSide'}>
  <div className="phoneTabs" role="tablist">{([['play', '현재 진행'], ['log', '진행 기록'], ['info', '정보창']] as const).map(([key, label]) => { const on = key === 'play' ? phonePlay : !phonePlay && sideTab === key; return <button key={key} type="button" role="tab" aria-selected={on} className={on ? 'active' : ''} onClick={() => { setPhonePlay(key === 'play'); if (key !== 'play') setSideTab(key); }}>{label}{key === 'info' && !on && infoFresh.length > 0 && <i className="newDot" role="img" aria-label="새 변화"/>}</button>; })}</div>
  <PlayIntro cover={game.cover} art={background} onDone={setTitleDone}>
    <div className="introTitle"><small>{session.log.length > 1 ? 'CONTINUE' : 'NEW GAME'}</small><b>{game.name}</b><span>Lv.{session.level || 1} · {placeName}</span>{shownGoal && <span>{shownGoal}</span>}<i className="introBar"/></div>
  </PlayIntro>
  {move.kind === 'map' && <div key={move.seq} className="cutIn cutInMap" aria-hidden="true">
    <div className="cutInMapBg">{background && <img src={background} alt="" draggable={false}/>}</div>
    <div className="cutInMapBody"><i className="cutInCompass"/><small>지역 이동</small><b>{m?.name}</b><span>{here?.name}</span><i/></div>
  </div>}
  {move.kind === 'place' && <div key={move.seq} className="cutIn cutInSweep cutInPlace" aria-hidden="true">
    <i className="cutInScrim"/>
    <div className="cutInBand">{background && <img src={background} alt="" draggable={false}/>}<i className="cutInHalftone"/><i className="cutInSpeed"/></div>
    <i className="cutInChevrons">»»»</i>
    <div className="cutInPlate"><small>이동</small><b>{here?.name}</b><span>{m?.name}</span></div>
  </div>}
  {/* Re-keying on a place or mode change replays the one-shot cut-in. */}
  {session.mode === 'combat' && session.combat && (() => {
    const c = session.combat, genre = defaultMapGenre(game), art = c.monster ? foeImage(genre, c.npc) : npcImage(game, c.npc), boss = !!findFoe(genre, c.npc)?.boss, final = c.npc === finalBoss(game);
    return <div key={wipeKey} className={`cutIn cutInBattle${boss ? ' cutInBoss' : ''}${final ? ' cutInFinal' : ''}`} aria-hidden="true">
      <div className="cutInSide cutInMe"><i className="cutInHalftone"/><img src={playerPortraitSrc(game)} alt="" draggable={false}/></div>
      <div className="cutInSide cutInFoe"><i className="cutInHalftone"/>{art && <img src={art} alt="" draggable={false} onError={e => { e.currentTarget.style.display = 'none'; }}/>}</div>
      <i className="cutInSpeed"/><i className="cutInSeam"/>
      <div className="cutInTag cutInTagMe"><small>Lv.{session.level || 1}</small><b>나</b></div>
      <div className="cutInTag cutInTagFoe"><small>{final ? 'FINAL BOSS' : boss ? 'BOSS' : 'ENEMY'} Lv.{c.level ?? levelForTier(c.power || 3)}</small><b>{c.npc}</b></div>
      <b className="cutInVs">VS</b>
      {final && <><i className="bossRays cutInRays"/><BossBands text="FINAL BATTLE"/><i className="cutInRunes"/><i className="cutInShock"/>{BOSS_BOLTS.map(b => <i key={b.left} className="bossBolt cutInBolt" style={{ left: b.left, animationDelay: b.delay }}/>)}<BossEmbers/></>}
      <div className="cutInBanner">{final ? 'FINAL BATTLE' : boss ? 'WARNING' : 'BATTLE START'}</div>
      <i className="cutInFlash"/>
    </div>;
  })()}
  {titleDone && session.threat && !session.mode && session.threat.npc === finalBoss(game) && (() => { const foe = findFoe(defaultMapGenre(game), session.threat.npc); return <FinalBossIntro key={`final-${session.threat.npc}`} name={session.threat.npc} art={foeImage(defaultMapGenre(game), session.threat.npc)} level={session.threat.level ?? levelForTier(foe?.power || 10)} desc={foe?.desc}/>; })()}
  {introNpc && <NpcCutIn key={introNpc} npc={introNpc} art={npcImage(game, introNpc, session.activeImageKey)} onDone={() => setSession(s => ({ ...s, metNpcs: [...new Set([...(s.metNpcs || []), introNpc])] }))}/>}
  <PlayStatus game={game} session={session} place={placeName} region={m?.name}/>
  <section className="playScenePanel">
    {/* The stage asks for the height that shows its image whole; the text below takes what is left. */}
    <div className={`sceneStage${session.mode === 'combat' ? ' sceneBattleMode' : ''}${showMap ? ' sceneMapMode' : ''}`} style={{ ['--sceneRatio' as string]: mapRatios[showMap && m ? m.baseImage || m.image : background] || 16 / 9 } as React.CSSProperties}>
      {background && <img className="sceneBackdrop" src={background} alt="" aria-hidden="true" draggable={false}/>}
      {background ?<img key={`${session.mapId}|${session.pinId}`} className="sceneBackground sceneArrive" src={background} alt="" draggable={false} ref={img => { if (img?.complete) noteMapRatio(background, img); }} onLoad={e => noteMapRatio(background, e.currentTarget)}/> : <div className="sceneBackground sceneFallback"/>}
      {move.kind === 'scene' && <div key={move.seq} className="sceneRibbon" aria-hidden="true"><small>현재 위치</small><b>{placeName}</b></div>}
      <div className="sceneTopBar">
      <button type="button" className={`sceneLocation${showMap ? ' open' : ''}`} disabled={!m || locked} aria-expanded={showMap} title={showMap ? '지도 닫기' : locked ? '지금은 이동할 수 없습니다' : '지도를 열어 이동'} onClick={() => setMapOpen(o => !o)}><b>{showMap ? <><X size={17}/> 닫기</> : <><MapIcon size={17}/> 지도</>}</b></button>
      <button type="button" className={`sceneLocation sceneQuestsButton${questsOpen ? ' open' : ''}`} aria-expanded={questsOpen} aria-controls="sceneQuests" onClick={() => setQuestsOpen(o => !o)}><b>{questsOpen ? <X size={17}/> : <ScrollText size={17}/>} 퀘스트{sideQuests.length > 0 && <em>{sideQuests.length}</em>}</b>{questNew && <i className="newDot" role="status" aria-label="새 퀘스트"/>}</button>
      <button type="button" className={`sceneLocation sceneShopButton${shopOpen ? ' open' : ''}${shopHint ? ' shopHint' : ''}`} disabled={!shopCity || locked} title={!shopCity ? '대도시(레븐홀트·사레타·아스테라)에서만 열 수 있습니다' : locked ? '지금은 상점에 갈 수 없습니다' : `${shopCity} 상점`} onClick={() => setShopOpen(true)}><b><Store size={17}/> 상점</b></button>
      {questsOpen && <div id="sceneQuests" className="sceneQuests" role="region" aria-label="진행 중인 퀘스트">{!sideQuests.length && !shownGoal ? <p className="sceneQuestsEmpty">진행 중인 퀘스트가 없습니다.</p> : <ul>{shownGoal && <li key="now" className="sceneQuestNow"><p><b>현재 목표</b> {shownGoal}</p>{session.questGivers?.[shownGoal] && <span>의뢰 · <b>{session.questGivers[shownGoal]}</b></span>}</li>}{sideQuests.map(q => <li key={q}><p>{q}</p>{session.questGivers?.[q] && <span>의뢰 · <b>{session.questGivers[q]}</b></span>}<button type="button" className="sceneQuestFocus" disabled={busy} onClick={() => focusQuest(q)}>이 목표 하기</button><button type="button" className="sceneQuestDrop" aria-label={`목표 포기: ${q}`} title="목표 포기" onClick={() => dropQuest(q)}><X size={13}/></button></li>)}</ul>}{(done => done.length > 0 && <details className="sceneQuestsDone"><summary>완료한 퀘스트 {done.length}</summary><ul>{done.map((q, i) => <li key={i}><p><Check size={12}/> {q}</p></li>)}</ul></details>)([...new Set(questsDone(session))].reverse())}</div>}
      </div>
      {showMap && m && <div className="stageMap">
        <div className="miniMap"><div className="stageMapFrame stageMapFollow" style={mapCamera(m, here, reachable, mapWhole)}>
          <img src={m.baseImage || m.image} alt={m.name} draggable={false} ref={img => { if (img?.complete) noteMapRatio(m.baseImage || m.image, img); }} onLoad={e => noteMapRatio(m.baseImage || m.image, e.currentTarget)}/>
          {m.pins.filter(p => p.kind !== 'event').map(p => { const current = p.id === here?.id; const near = reachable.includes(p.id); return <button key={p.id} type="button" className={`miniMapPin ${current ? 'current' : near ? 'near' : 'far'}${p.kind === 'exit' ? ' exit' : ''}`} style={{left:`${p.x}%`,top:`${p.y}%`}} aria-disabled={!near || locked} title={current ? `현재 위치: ${p.name}` : near ? (p.kind === 'exit' ? p.name : `${p.name}${josa(p.name, '로')} 이동`) : `${p.name} · 너무 멀어서 바로 갈 수 없습니다`} onClick={() => { if (near && !locked) { setMapOpen(false); void moveTo(p); } }}><i aria-hidden="true"/></button>; })}
          {here && <img className="miniMapPlayer" src={playerPortraitSrc(game)} alt="플레이어 현재 위치" draggable={false} style={{left:`${here.x}%`,top:`${here.y}%`}}/>}
        </div></div>
        <button type="button" className="stageMapWhole" onClick={() => setMapWhole(w => !w)}>{mapWhole ? '내 주변 보기' : '전체 지도 보기'}</button>
        <p className="stageMapHint">밝게 표시된 가까운 장소를 누르거나, 선택지·직접 입력으로 이동하세요.</p>
      </div>}
      {!showMap && !session.mode && !session.threat && (session.party || []).length > 0 && <div className="partyStrip">{(session.party || []).map(n => { const face = npcImage(game, n), temp = !!session.tempParty?.[n]; return <button key={n} type="button" className={`partyTalk${temp ? " temp" : ""}`} disabled={busy} title={`${n}${josa(n, "와")} 대화${temp ? ` · 임시 동행: ${session.tempParty![n]}` : ""}`} aria-label={`${temp ? "임시 동행" : "동행"} ${n}와(과) 대화`} onClick={() => void startTalk(n)}><span className="partyTalkFace">{face ? <img src={face} alt="" draggable={false}/> : <Users size={20}/>}<em className="partyTag">{temp ? "임시 동행" : "동행"}</em></span><small><MessageCircle size={10}/> {n}</small><span className="partyLv">Lv.{npcLevel(session, n) || 3}</span></button>; })}</div>}
      {!showMap && session.mode !== 'combat' && !session.threat && <div className={`sceneNpcs${session.mode === 'talk' ? ' sceneTalking' : ''}`}>{(() => {
        const mine = talkThread.filter(t => t.speaker === 'me');
        const speaking = talkThread[talkThread.length - 1]?.speaker === 'me';
        return <figure key="__player" className={`sceneNpc scenePlayer${speaking ? ' scenePlayerSpeaking' : ''}`}><div key={`me-${mine.length}`} className={`sceneNpcBody${speaking ? ' npcTalk' : ''}`}><img src={playerPortraitSrc(game)} alt="플레이어" draggable={false}/></div><figcaption>나</figcaption></figure>;
      })()}{npcs.map(n => {
        const partner = session.mode === 'talk' && n.name === session.talkNpc;
        const npcLines = partner ? talkThread.filter(t => t.speaker === 'npc') : [];
        const lastLine = npcLines[npcLines.length - 1];
        // Re-keying on each new line restarts the one-shot motion.
        return <figure key={n.name} className={`sceneNpc${partner ? ' sceneNpcFocus' : session.mode === 'talk' ? ' sceneNpcDim' : ''}${partner && busy ? ' sceneNpcListening' : ''}`}>
          <div key={partner ? `line-${npcLines.length}` : 'still'} className={`sceneNpcBody${lastLine ? ' ' + gestureMotion(lastLine.gesture, lastLine.line) : ''}`}>{n.image ? <img src={n.image} alt={n.name} draggable={false}/> : <div className="sceneNpcSilhouette"><Users size={42}/></div>}</div>
          <figcaption className={`nameTag-${attitudeTier((session.relationships || []).find(r => r.name.trim() === n.name.trim())?.affection ?? 0).tone}`}>{n.name}</figcaption></figure>; })}</div>}
      {session.mode === 'combat' && session.combat && (() => {
        const c = session.combat;
        const ev = c.last;
        const enemyImage = npcImage(game, c.npc);
        const pop = (value: number | null | undefined, crit?: boolean) => value === null || value === undefined ? null : value > 0 ? { text: `-${value}`, cls: crit ? ' crit' : '' } : { text: 'MISS', cls: ' miss' };
        const enemyPop = pop(ev?.dealt, ev?.critDealt), playerPop = pop(ev?.taken, ev?.critTaken), grit = gritOf(game, session), gm = maxManaOf(game, session), gp = manaNow(game, session);
        const react = (value: number | null | undefined, crit?: boolean) => value === null || value === undefined ? '' : value > 0 ? ` battleHit${crit ? ' battleCrit' : ''}` : ' battleDodge';
        // Each exchange re-keys the fighters so it replays: I dash in and strike, return, then the foe dashes back at me.
        return <div className={`battleStage battle-${defaultMapGenre(game)}`}>
          {ev?.finisher && <div key={`f${c.round}`} className="finisherCut" aria-hidden="true"><i className="fxDim"/><div className="fxPanel"><img src={playerPortraitSrc(game)} alt="" draggable={false}/><div className="fxName"><small>ULTIMATE</small><b>{ev.finisher}</b></div></div><i className="fxSlash"/><i className="fxFlash"/></div>}
          <div className="battleSide battlePlayer">
            {(session.party || []).filter(n => n !== c.npc).length > 0 && <div className="battleAllyRow">{(session.party || []).filter(n => n !== c.npc).map(ally => { const face = npcImage(game, ally); const struck = !!ev?.allies?.includes(ally); return <figure key={`${ally}-${c.round}`} className={`battleAlly${struck ? ' battleAllyHit' : ''}`}>{face ? <img src={face} alt={ally} draggable={false}/> : <Users size={20}/>}<figcaption>{ally} Lv.{npcLevel(session, ally) || 3}</figcaption></figure>; })}</div>}<div className="battleHp"><span>나</span><div><i style={{width:`${Math.max(0, Math.min(100, session.hp / Math.max(1, maxHpOf(game, session)) * 100))}%`}}/></div><b>{session.hp}/{maxHpOf(game, session)}</b></div>{grit && <div className={`battleHp battleGrit${gp >= gm ? ' full' : ''}`}><span>MP</span><div><i style={{width:`${gp / Math.max(1, gm) * 100}%`}}/></div><b>{gp >= gm ? 'MAX' : `${gp}/${gm}`}</b></div>}{gearOf(session.equipped, session.itemInfo).caster && maxManaOf(game, session) > 0 && (() => { const mm = maxManaOf(game, session), mp = Math.min(mm, session.mana ?? mm), gauge = Math.min(SPELL_GAUGE, c.castGauge || 0); return <><div className="battleHp battleMp"><span>MP</span><div><i style={{width:`${mp / mm * 100}%`}}/></div><b>{mp}/{mm}</b></div><div className="battleHp battleCast"><span>시전</span><div><i style={{width:`${gauge / SPELL_GAUGE * 100}%`}}/></div><b>{Math.round(gauge / SPELL_GAUGE * 100)}%</b></div></>; })()}
            <div key={`p${c.round}`} className={`battleBody${ev && !c.result ? ' battleLungeRight' : ''}`}>
              <div className={`battleReact${c.result === 'lose' ? ' battleDown' : react(ev?.taken, ev?.critTaken) + ' battleLate'}`}><img src={playerPortraitSrc(game)} alt="플레이어" draggable={false}/></div>
            </div>
            {playerPop && <span key={`pp${c.round}`} className={`battlePop battleLate${playerPop.cls}`}>{playerPop.text}</span>}
            {!!ev?.taken && <i key={`ps${c.round}`} className="battleSlash battleSlashBack battleLate" aria-hidden="true"/>}
          </div>
          <div className="battleSide battleEnemy">
            <div className="battleHp"><span>{c.npc} Lv.{c.enemyMaxHp > 0 ? c.level ?? levelForTier(c.power || 3) : '?'}</span><div><i style={{width:`${c.enemyMaxHp > 0 ? c.enemyHp / c.enemyMaxHp * 100 : 100}%`}}/></div><b>{c.enemyMaxHp > 0 ? `${c.enemyHp}/${c.enemyMaxHp}` : '?/?'}</b></div>
            <div key={`e${c.round}`} className={`battleBody${ev && ev.taken !== null && !c.result ? ' battleLungeLeft battleCounter' : ''}`}>
              <div className={`battleReact${c.result === 'win' ? ' battleDown' : react(ev?.dealt, ev?.critDealt) + ' battleEarly'}`}>{enemyImage && !c.monster ? <img src={enemyImage} alt={c.npc} draggable={false}/> : c.monster ? <div className="battleMonsterArt">{foeImage(defaultMapGenre(game), c.npc) && <img src={foeImage(defaultMapGenre(game), c.npc)} alt={c.npc} draggable={false} onLoad={e => e.currentTarget.parentElement?.classList.add('hasArt')} onError={e => { e.currentTarget.style.display = 'none'; }}/>}<div className="sceneNpcSilhouette battleMonster"><Skull size={54}/></div></div> : <div className="sceneNpcSilhouette"><Users size={42}/></div>}</div>
            </div>
            {enemyPop && <span key={`ep${c.round}`} className={`battlePop battleEarly${enemyPop.cls}${ev?.finisher ? ' finisher' : ''}`}>{enemyPop.text}</span>}
            {!!ev?.dealt && <i key={`es${c.round}`} className="battleSlash battleEarly" aria-hidden="true"/>}
          </div>
        </div>;
      })()}
      {!showMap && session.threat && !session.mode && (() => {
        // The foe blocking the way stands on the stage while the player decides to fight or run.
        const t = session.threat;
        const art = t.monster ? foeImage(defaultMapGenre(game), t.npc) : npcImage(game, t.npc);
        return <figure className={`sceneThreat${t.npc === finalBoss(game) ? ' sceneThreatFinal' : ''}`}>
          <div className="battleMonsterArt">{art && <img src={art} alt={t.npc} draggable={false} onLoad={e => e.currentTarget.parentElement?.classList.add('hasArt')} onError={e => { e.currentTarget.style.display = 'none'; }}/>}<div className="sceneNpcSilhouette battleMonster"><Skull size={54}/></div></div>
          {(() => {
            const foe = t.monster ? findFoe(defaultMapGenre(game), t.npc) : undefined, level = t.level ?? (foe ? foeLevel(game, session, foe) : npcLevel(session, t.npc) || 3);
            // A monster's fight is built from its tier and level (startCombat), so its 전투력 is exact; a person's numbers come from the GM.
            const odds = threatOdds(t), last = t.npc === finalBoss(game);
            return <figcaption>{t.npc} Lv.{level}{odds && <><em className={`threatOdds odds${odds.winRate >= 0.75 ? 'Good' : odds.winRate >= 0.4 ? 'Risky' : 'Bad'}`}>{odds.label} · 승률 {Math.round(odds.winRate * 100)}%</em><small className="threatPower">전투력 {formatPower(odds.power)}</small>{last && <small className="threatReady">권장 전투력 {formatPower(bossReady(game))}</small>}{last && bossShort(game, session) && <b className="threatEarly">아직 이릅니다. 더 강해져서 오십시오.</b>}</>}</figcaption>;
          })()}
        </figure>;
      })()}
      {vnPages.length > 0 && (() => {
        const page = vnPages[vnAt];
        const canGo = vnAt + 1 < vnPages.length || reading;
        return <div className={`vnBox${canGo ? ' vnReady' : ''}`} role="button" tabIndex={0} aria-label="다음"
          onClick={nextPage} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); nextPage(); } }}>
          <p className="vnText">{page.text}</p>
          {reading && <button type="button" className="vnSkip" onClick={e => { e.stopPropagation(); finishReading(); }}>건너뛰기</button>}
          <span className="vnCount">{vnAt + 1}/{vnPages.length}{streaming ? '…' : ''}</span>
          <span className={`vnNext${canGo ? '' : ' vnWait'}`} aria-hidden="true">▽</span>
        </div>;
      })()}
      {busy && session.mode !== 'talk' && vnPages.length === 0 && <div className="sceneBusy">이야기가 이어지고 있습니다... <BusySeconds/></div>}
    </div>
    {/* On desktop this box floats over the stage's bottom, visual-novel style (style.css), so the stage never resizes. */}
    <div className={`sceneBody${reading ? ' sceneBodyReading' : ''}`}>
    {session.pendingCheck && <div className="diceCheckPanel"><div className="diceCheckTop"><strong><Dices size={18}/> {session.pendingCheck.label} 판정</strong><span>{WEIGHT_LABEL[session.pendingCheck.weight || weightOf(session.pendingCheck.dc) || 'normal']} · DC {session.pendingCheck.dc}{session.pendingCheck.impact && session.pendingCheck.impact !== 'later' ? ` · ${{ combat: '이어질 전투', boss: '최종 보스전' }[session.pendingCheck.impact]}에 영향` : ''}</span></div><p>{session.pendingCheck.reason}</p>{(() => { const b = checkBonus(session.pendingCheck), need = Math.max(2, Math.min(20, session.pendingCheck.dc - b.modifier)); return <p className="diceBonus">{b.statName} {b.score} → {b.modifier ? <b>보정 {b.modifier > 0 ? '+' : '−'}{Math.abs(b.modifier)}</b> : <b>보정 없음</b>} · 주사위 <b>{need}</b> 이상이면 성공</p>; })()}{(() => { const c = session.pendingCheck, won = rollOutcome(game, session, c, true), lost = rollOutcome(game, session, c, false);
      return <ul className="diceStakes"><li className="win"><b>성공</b> {c.success}{won.label && <em className="diceGain"> {won.label}</em>}</li><li className="lose"><b>실패</b> {c.failure}{lost.label && <em className="diceGain"> {lost.label}</em>}</li></ul>; })()}<div className="diceCheckActions"><button type="button" className="btn primary" disabled={busy} onClick={() => void roll()}><Dices size={17}/> D20 굴리기</button><button type="button" className="btn" disabled={busy || !!diceRoll} onClick={skipCheck} title="이 행동을 그만두고 나머지 선택지로 돌아갑니다">굴리지 않는다</button></div><small className="diceSkipHint">굴리지 않으면 이 행동은 하지 않고, 남은 선택지로 돌아갑니다.</small></div>}
    {session.mode === 'combat' && session.combat ? <div className="combatPanel">
      <div className="combatHeader"><strong><Swords size={16}/> 전투 · {session.combat.npc}</strong><span>{session.combat.round <= 1 ? '준비' : `${session.combat.round - 1}합`}</span></div>
      <p className="combatAuto">{session.combat.result ? '전투가 끝났습니다.' : session.combat.round < 1 || busy ? '상대를 살피는 중...' : '자동 전투 진행 중 — 오른쪽 진행 기록에서 상황을 확인하세요.'}</p>
      {/* The one hand the player has in an auto fight: drinking a potion; the next exchange starts from the healed HP. */}
      {!session.combat.result && session.combat.round >= 1 && (() => { const potion = (session.inventory || []).find(n => healShareOf(n, infoOf(n, session.itemInfo)) > 0), left = potion ? (session.inventory || []).filter(n => n === potion).length : 0, full = session.hp >= maxHpOf(game, session); return <div className="combatActions"><button type="button" className="btn" disabled={!potion || full} title={full ? 'HP가 가득 찼습니다' : undefined} onClick={() => potion && useItem(potion)}><Heart size={15}/> {potion ? `${potion} 마시기 (${left}개)` : '마실 물약 없음'}</button></div>; })()}
    </div>
    : session.mode === 'talk' && session.talkNpc ? <div className="talkPanel">
      <div className="talkHeader"><strong><MessageCircle size={16}/> {session.talkNpc}</strong></div>
      <div className="talkThread" ref={talkRef}>
        {talkThread.map((t, i) => <TalkBubble key={i} t={t} image={t.speaker === 'npc' ? npcImage(game, t.name) : undefined} typing={i === talkThread.length - 1 && t.speaker === 'npc'} onTyped={() => setTypedTalk(talkKey)}/>)}
        {session.talkEnded && !busy && !talkTyping && <div className="talkEndedLine" role="status"><span>대화가 종료되었습니다</span></div>}
        {busy && <div className="talkRow talkNpc"><span className="talkAvatar">{npcImage(game, session.talkNpc) ? <img src={npcImage(game, session.talkNpc)} alt=""/> : session.talkNpc.slice(0, 1)}</span><div className="talkBody"><div className="talkBubbleBox talkTyping" aria-label="입력 중"><i/><i/><i/></div></div></div>}
      </div>
      {!busy && !talkTyping && !session.talkEnded && !!choices.length && <div className="talkSuggestions">{choices.slice(0, 3).map((line, i) => <button key={`${i}-${line}`} type="button" onClick={() => void sayToNpc(line)}><span className="gmChoiceNumber">{i + 1}</span>{line}</button>)}</div>}
      {session.talkEnded ? <button type="button" className="btn primary talkEndButton" disabled={busy || talkTyping} onClick={() => void endTalk()}>대화 끝내기</button> : <form className="talkInput" onSubmit={e => { e.preventDefault(); void sayToNpc(action); }}><input value={action} onChange={e => setAction(e.target.value)} maxLength={300} disabled={busy} placeholder={`${session.talkNpc}에게 메시지 보내기`} aria-label="대사 입력"/><button className="btn primary" type="submit" disabled={busy || !action.trim()}><Send size={15}/> 보내기</button><button type="button" className="btn" disabled={busy || talkTyping} onClick={() => void endTalk()}>대화 끝내기</button></form>}
    </div>
    : session.threat ? <div className={`encounterPanel threatPanel${session.threat.npc === finalBoss(game) ? ' threatFinal' : ''}`}>
      {(() => { const foe = session.threat.monster ? findFoe(defaultMapGenre(game), session.threat.npc) : undefined; const tier = foe?.power ?? session.npcPower?.[session.threat.npc] ?? 3; return <FoeCard game={game} name={session.threat.npc} tier={tier} level={session.threat.level} desc={foe?.desc} boss={!!foe?.boss} final={session.threat.npc === finalBoss(game)}/>; })()}
      <div className="encounterActions">
        <button type="button" className="encounterAction encounterFight" disabled={busy} onClick={() => void faceThreat()}><Swords size={22}/><strong>싸운다</strong></button>
        <button type="button" className="encounterAction encounterFlee" disabled={busy} onClick={() => void fleeThreat()}><Footprints size={22}/><strong>도망친다</strong>{(session.reputation || 0) > 0 && <small>명성 -{Math.min(session.reputation || 0, FLEE_REPUTATION)}</small>}</button>
      </div>
    </div>
    : encounterNpc && !session.pendingCheck && introNpc === encounterNpc ? null
    : encounterNpc && !session.pendingCheck ? <div className="encounterPanel">
      <p className="encounterWho"><b>{encounterNpc}</b>{josa(encounterNpc, '와')} 마주쳤습니다</p>
      <div className="encounterActions">
        <button type="button" className="encounterAction encounterTalk" disabled={busy} onClick={() => void startTalk(encounterNpc)}><MessageCircle size={22}/><strong>대화하기</strong></button>
        {<button type="button" className="encounterAction encounterFight" disabled={busy} onClick={() => void startFight(encounterNpc)}><Swords size={22}/><strong>싸우기</strong></button>}
        <button type="button" className="encounterAction encounterIgnore" disabled={busy} onClick={() => void ignoreNpc(encounterNpc)}><EyeOff size={22}/><strong>무시하기</strong></button>
      </div>
    </div>
    : <>
    {!session.mode && !session.threat && !session.pendingCheck && !session.goalCompleted && !busy && <div className="gmChoices">{!choices.length && <button type="button" className="gmChoiceButton" onClick={() => void redrawChoices()}><span className="gmChoiceNumber"><RotateCcw size={14}/></span><span>다음 행동 선택지 받기</span><ChevronRight size={16}/></button>}{choices.slice(0, 3).map((choice, index) => <button key={`${index}-${choice}`} type="button" className="gmChoiceButton" onClick={() => void sendPlayerAction(choice)}><span className="gmChoiceNumber">{index + 1}</span><span>{choice.replace(/^\s*[(\[]?\s*특이한\s*행동\s*\d?\s*[)\]]?\s*[:：\-—]?\s*/, '')}</span><ChevronRight size={16}/></button>)}
      <form className="gmChoiceButton gmChoiceOwn" onSubmit={e => { e.preventDefault(); const v = ownAction.trim(); if (v) { setOwnAction(''); void sendPlayerAction(v); } }}><MessageCircle size={18} className="gmChoiceOwnIcon"/><span className="gmChoiceOwnTag">직접 쓰기</span><input value={ownAction} onChange={e => setOwnAction(e.target.value)} maxLength={300} placeholder="원하는 행동을 직접 입력합니다." aria-label="직접 행동 입력"/><button type="submit" disabled={!ownAction.trim()} aria-label="행동하기"><ChevronRight size={16}/></button></form></div>}
    {interactable && !locked && <button type="button" className="btn sceneInteract" onClick={interact}><Sparkles size={15}/> {here!.name}에서 상호작용하기</button>}
    </>}
    </div>
  </section>
  {shopOpen && shopCity && !locked && <ShopPanel game={game} session={session} city={shopCity} onBuy={buyItem} onSellJunk={sellAllJunk} onClose={() => setShopOpen(false)}/>}
  {session.mode === 'combat' && session.combat?.result && <div className={`battleResultBackdrop battleResultLate`} role="dialog" aria-modal="true" aria-labelledby="battle-result-title"><div className={`battleResultModal ${session.combat.result}`}>
    <span className="battleResultIcon"><Swords size={28}/></span>
    <h2 id="battle-result-title">{session.combat.result === 'win' ? '승리!' : '패배'}</h2>
    <p>{Math.max(0, session.combat.round - 1)}합 만에 {session.combat.npc}{session.combat.result === 'win' ? `${josa(session.combat.npc, '을')} 쓰러뜨렸습니다.` : '에게 쓰러졌습니다.'}</p>
    <div className="battleResultStats"><span>입힌 피해 <b>{session.combat.totalDealt || 0}</b></span><span>받은 피해 <b>{session.combat.totalTaken || 0}</b></span><span>남은 HP <b>{session.hp}/{maxHpOf(game, session)}</b></span></div>
    <button type="button" className="btn primary" disabled={busy} autoFocus onClick={() => void finishBattle()}>확인</button>
  </div></div>}
  {levelBurst && levelOut && <div key={levelBurst.key} className="repBurst levelBurst" role="status" onClick={() => setLevelBurst(null)}>
    <Sparkles size={34}/>
    <strong>레벨 업!</strong>
    <b>Lv.{levelBurst.level}</b>
    <span>최대 HP {maxHpOf(game, session)} · 공격과 회피가 강해졌습니다</span>
  </div>}
  {awakenBurst && <div key={awakenBurst.key} className="repBurst awakenBurst" role="status" onClick={() => setAwakenBurst(null)}>
    <Zap size={34}/>
    <strong>신의 가호 — 각성!</strong>
    <b>Lv.{awakenBurst.level}</b>
    <span>쓰러진 자리에서 다시 일어섰습니다. 전투가 이어집니다.</span>
  </div>}
  {itemBurst && itemOut && <div key={itemBurst.key} className={`repBurst itemBurst grade${itemBurst.info.grade}`} role="status" onClick={() => setItemBurst(null)}>
    <Sparkles size={34}/>
    <strong>{itemBurst.info.kind === 'item' ? '아이템 획득!' : `${GRADE_LABELS[itemBurst.info.grade]} 장비 획득!`}</strong>
    <b>{itemBurst.name}</b>{itemBurst.more > 0 && <span>외 {itemBurst.more}개</span>}
    <span>{[KIND_LABELS[itemBurst.info.kind], bonusText(itemBurst.info, itemBurst.name)].filter(Boolean).join(' · ')}</span>
    {itemBurst.info.skill && <span className="itemBurstSkill">{skillText(itemBurst.info)}</span>}
  </div>}
  {repBurst && repOut && <div key={repBurst.key} className={`repBurst${repBurst.delta < 0 ? ' infamy' : ''}`} role="status" onClick={() => setRepBurst(null)}>
    <Award size={34}/>
    <strong>{repBurst.delta > 0 ? '명성 대폭 상승!' : '명성 급락!'}</strong>
    <b>{formatReputation(repBurst.delta)}</b>
    <span>{repBurst.total.toLocaleString('ko-KR')} · {reputationRank(repBurst.total)}</span>
  </div>}
  {affBurst && affOut && <div key={affBurst.key} className={`affBurst${affBurst.lines.every(l => /호감도 -/.test(l)) ? ' affDown' : ''}`} role="status" onClick={() => setAffBurst(null)}>
    {[0, 1, 2, 3, 4].map(i => <Heart key={i} className="affFloat" size={18} fill="currentColor" style={{ '--i': i } as CSSProperties}/>)}
    <Heart className="affHeart" size={44} fill="currentColor"/>
    {affBurst.lines.map(l => { const m = /^(.*) 호감도 ([+-]\d+) \((.*)\)$/.exec(l); return m ? <div key={l} className="affLine"><strong>{m[1]}</strong><b>{m[2].startsWith('+') ? '♥ ' : ''}{m[2]}</b><span>{m[3]}</span></div> : <div key={l} className="affLine"><strong>{l}</strong></div>; })}
  </div>}
  {diceRoll && session.pendingCheck && (() => { const r = diceRoll.result, need = Math.max(2, Math.min(20, r.dc - r.modifier)); return <div className="battleResultBackdrop" role="dialog" aria-modal="true" aria-labelledby="dice-roll-title"><div className={`battleResultModal diceRollModal${diceRoll.done ? (r.success ? ' win' : ' lose') : ''}`}>
    <h2 id="dice-roll-title"><Dices size={20}/> {r.label} 판정</h2>
    <div className="diceNeed"><span>목표 DC <b>{r.dc}</b></span><span>주사위 <b>{need}</b> 이상 필요</span></div>
    <div className={`diceFace${diceRoll.done ? ' landed' : ' rolling'}${diceRoll.done && r.critical ? ' crit' : ''}`} aria-live="polite">{diceRoll.face}</div>
    <ul className="diceMods">
      <li><span>D20</span><b>{diceRoll.done ? r.die : '?'}</b></li>
      <li><span>{diceRoll.statName} {diceRoll.score} 보정</span><b>{r.modifier >= 0 ? '+' : '−'}{Math.abs(r.modifier)}</b></li>
      <li className="diceTotal"><span>합계</span><b>{diceRoll.done ? r.total : '?'} <small>/ DC {r.dc}</small></b></li>
    </ul>
    <small className="diceRule">1은 항상 실패, 20은 항상 성공입니다.</small>
    {diceRoll.done && <div className="diceVerdict"><strong>{r.critical || (r.success ? '성공!' : '실패')}</strong>{(r.success ? r.onSuccess : r.onFailure) && <span>{r.success ? r.onSuccess : r.onFailure}</span>}</div>}
    <button type="button" className="btn primary" disabled={!diceRoll.done || busy} autoFocus onClick={() => void confirmRoll()}>{diceRoll.done ? '확인' : '굴리는 중…'}</button>
  </div></div>; })()}
  {/* Shown as soon as the clear is settled, mid-talk too (user: waiting for the talk to end, it got lost behind the next scenes). */}
  {questClear && <div key={questClear.key} className="battleResultBackdrop" role="dialog" aria-modal="true" aria-labelledby="quest-clear-title"><div className="battleResultModal questClear" onClick={e => e.stopPropagation()}>
    <span className="battleResultIcon"><Trophy size={30}/></span>
    <h2 id="quest-clear-title">퀘스트 클리어!</h2>
    <ul className="questClearList">{questClear.quests.map(q => <li key={q.name}><Check size={14}/><span>{q.name}{q.giver && <small>의뢰인 {q.giver}</small>}</span></li>)}</ul>
    <div className="questClearRewards"><strong>보상</strong>
      <span><Sparkles size={13}/> 경험치 <b>+{questClear.xp.toLocaleString('ko-KR')}</b></span>
      {!!questClear.gold && <span><Coins size={13}/> 골드 <b>{questClear.gold > 0 ? '+' : ''}{questClear.gold.toLocaleString('ko-KR')}</b></span>}
      {questClear.reputation !== 0 && <span><Award size={13}/> 명성 <b>{formatReputation(questClear.reputation)}</b><small>{questClear.total.toLocaleString('ko-KR')} · {reputationRank(questClear.total)}</small></span>}
      {questClear.items.length > 0 && <span><Package size={13}/> 획득 {questClear.items.map(n => { const it = infoOf(n, session.itemInfo); return <b key={n} className={`itemName grade${it.grade}`} title={itemTitle(n, it)}>{it.grade > 0 ? `[${GRADE_LABELS[it.grade]}] ` : ''}{n}</b>; })}</span>}
      {questClear.levelTo > questClear.levelFrom && <span className="questClearLevel"><Zap size={13}/> 레벨 업 <b>Lv.{questClear.levelFrom} → Lv.{questClear.levelTo}</b></span>}
    </div>
    {questClear.next && <p className="questClearNext"><Flag size={13}/> 다음 목표 <b>{questClear.next}</b></p>}
    <button type="button" className="btn primary" autoFocus onClick={() => setQuestClear(null)}>확인</button>
  </div></div>}
  {partyResult && (() => { const face = npcImage(game, partyResult.npc); return <div className="battleResultBackdrop" role="dialog" aria-modal="true" aria-labelledby="party-result-title" onClick={() => { if (!partyResult.thinking) setPartyResult(null); }}><div className={`battleResultModal partyResult ${partyResult.thinking ? 'thinking' : partyResult.accepted ? 'accepted' : 'declined'}${partyResult.temp ? ' partyTemp' : ''}`} onClick={e => e.stopPropagation()}>
    <span key={partyResult.thinking ? 'wait' : 'done'} className="partyResultFace">{face ? <img src={face} alt={partyResult.npc} draggable={false}/> : <Users size={30}/>}</span>
    {partyResult.thinking ? <>
      <h2 id="party-result-title" className="partyThinkingTitle">고민 중<span className="partyDots" aria-hidden="true"><i/><i/><i/></span></h2>
      <p>{partyResult.npc}{josa(partyResult.npc, '이')} 당신의 제안을 곰곰이 생각하고 있습니다…</p>
      <div className="partyChance"><span>합류 확률 <b>{Math.round(partyResult.chance * 100)}%</b></span><div className="partyChanceTrack"><i style={{width:`${Math.round(partyResult.chance * 100)}%`}}/></div></div>
    </> : <>
      <h2 id="party-result-title" className="partyVerdict">{partyResult.temp ? '임시 동행!' : partyResult.accepted ? '합류!' : '거절'}</h2>
      <p>{partyResult.temp ? `${partyResult.npc}${josa(partyResult.npc, '이')} 이번 일이 끝날 때까지 함께 싸웁니다.` : partyResult.accepted ? `${partyResult.npc}${josa(partyResult.npc, '이')} 파티에 합류했습니다. 이제 전투에서 함께 싸웁니다.` : `${partyResult.npc}${josa(partyResult.npc, '이')} 파티 권유를 거절했습니다.`}</p>
      {!partyResult.accepted && !partyResult.temp && partyResult.why && <p className="partyWhy">{partyResult.why}</p>}
      <button type="button" className="btn primary" autoFocus onClick={() => setPartyResult(null)}>확인</button>
    </>}
  </div></div>; })()}
  <section className="playChatPanel playLogPanel">
    <p className="currentGoal"><b>현재 목표:</b> {shownGoal || '없음'}</p>
    <div className="sideTabs" role="tablist">{([['log', '진행 기록'], ['info', '정보창']] as const).map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={sideTab === key} className={sideTab === key ? 'active' : ''} onClick={() => setSideTab(key)}>{label}{key === 'info' && sideTab !== 'info' && infoFresh.length > 0 && <i className="newDot" role="img" aria-label="새 변화"/>}</button>)}</div>
    {/* Hidden, not unmounted: the info tab keeps its picked item and inner tab. */}
    <div className="sideInfo" hidden={sideTab !== 'info'}><CharacterPanel game={game} session={session} portrait={game.playerPortrait} onInvite={inviteToParty} onLeave={leaveParty} onTalk={!busy && !session.mode ? npc => void startTalk(npc) : undefined} onEquip={toggleEquip} onUse={useItem} onDiscard={discardItem} onSellJunk={sellAllJunk} locked={storyBusy} visible={sideTab === 'info'} fresh={infoFresh} onSeen={keys => setInfoSeen(seen => { const now = infoMarks(session); return seen && keys.every(k => seen[k] === now[k]) ? seen : { ...seen, ...Object.fromEntries(keys.map(k => [k, now[k]])) }; })}/></div>
    <div className="sideLog" hidden={sideTab !== 'log'}>
    <div className="logActions"><button type="button" className="btn logExport" title="진행 기록을 JSON 파일로 저장" onClick={() => { const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([JSON.stringify(session, null, 1)], { type: 'application/json' })); link.download = `${game.name.replace(/[^a-zA-Z0-9가-힣_-]/g, '_') || 'game'}_진행기록_${new Date().toLocaleString('sv-SE').slice(5, 16).replace(/[-: ]/g, '')}.json`; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000); }}><Download size={14}/> JSON</button></div>
    <div className="chatLog storyLog" ref={chatRef}>{(() => { const items = groupLog(session.log); const lastTalk = items.map(x => x.kind).lastIndexOf('talk'); const lastBattle = items.map(x => x.kind).lastIndexOf('battle'); const start = Math.max(0, items.length - logShown); return <>{start > 0 && <button type="button" className="btn storyMore" onClick={() => setLogShown(n => n + LOG_PAGE)}>이전 기록 {Math.min(start, LOG_PAGE)}개 더 보기 · 남은 {start}개</button>}{items.slice(start).map((item, k) => { const i = k + start; if (reading && freshFrom !== null && i >= freshFrom) return null; if (item.kind === 'battle') { const name = item.lines[0]?.match(/^(.+?)의 체력/)?.[1] || '상대'; const outcome = item.lines[item.lines.length - 1]?.match(/^(승리|패배)/)?.[1]; const rows = <ul className="battleLines">{item.lines.map((l, j) => <li key={j} className={/^승리/.test(l) ? 'win' : /^패배/.test(l) ? 'lose' : /내 공격 명중/.test(l) ? 'dealt' : /반격 명중/.test(l) ? 'taken' : /전투 시작$/.test(l) ? 'start' : 'miss'}>{l}</li>)}</ul>; return session.mode === 'combat' && i === lastBattle ? <div key={i} className="battleRecord battleLive"><div className="battleRecordTitle"><Swords size={14}/> {name}{josa(name, '와')} 전투 중</div>{rows}</div> : <details key={i} className="talkRecord battleRecord"><summary><Swords size={14}/> {name}{josa(name, '와')}의 전투{outcome ? ` · ${outcome}` : ''}</summary>{rows}</details>; } if (item.kind === 'talk') { const name = item.lines.find(t => t.speaker === 'npc')?.name || ''; return session.mode === 'talk' && i === lastTalk ? <div key={i} className="talkRecord talkLive"><MessageCircle size={14}/> {name ? `${name}${josa(name, '와')} 대화 중` : '대화 중'} · 가운데 창에서 이어집니다</div> : <details key={i} className="talkRecord" open={i === lastTalk}><summary><MessageCircle size={14}/> {name ? `${name}${josa(name, '와')}의 대화` : '대화'} · {item.lines.filter(t => t.speaker !== 'scene').length}마디</summary><div className="talkThread talkThreadLog">{item.lines.map((t, j) => <TalkBubble key={j} t={t} image={t.speaker === 'npc' ? npcImage(game, t.name) : undefined}/>)}<div className="talkEndedLine"><span>대화가 종료되었습니다</span></div></div></details>; } const entry = item.entry; const player = entry.startsWith('플레이어:'); const world = entry.startsWith('세상:'); const host = entry.startsWith('사회자:'); const system = entry.startsWith('시스템:') || entry.startsWith('주사위:') || world || host; const event = entry.startsWith('이벤트:'); const prologue = entry.startsWith('프롤로그:'); const content = storyText(entry.replace(/^(GM:|플레이어:|시스템:|주사위:|이벤트:|프롤로그:|세상:|사회자:)\s*/, '')); const dice = entry.startsWith('주사위:'); const heading = content.match(/^【([^】]+)】\s*/); const body = heading ? content.slice(heading[0].length) : content; const fresh = freshFrom !== null && i >= freshFrom && !prologue; const Icon = player ? CheckCircle2 : event ? Flag : dice ? Dices : world ? Globe : host ? MessageCircle : system ? Info : BookOpen; const label = <span className="storyEntryLabel"><Icon size={15}/> {player ? '선택' : event ? '이벤트' : prologue ? `프롤로그 · ${prologueTitle(game)}` : dice ? '판정' : world ? '세상의 반응' : host ? '사회자' : system ? '변화' : heading?.[1] || '장면'}{fresh && <span className="freshHint">NEW</span>}</span>; return player || system ? <div key={i} className={`storyEntry ${player ? 'storyPlayer' : 'storySystem'}${world ? ' storyWorld' : ''}${host ? ' storyHost' : ''}`}>{label}<div className="storyEntryText">{player ? content : withAffectionColors(content)}</div></div> : <details key={i} open className={`storyEntry ${event ? 'storyEvent' : 'storyGM'}${fresh ? ' storyFresh' : ''}`} onClick={e => { if (fresh) { e.preventDefault(); setFreshFrom(null); } }}><summary>{label}<span className="storyPreview">{body}</span></summary><div className="storyEntryText"><StoryProse text={body}/></div></details>; })}</>; })()}</div>
    </div>
  </section>
  </div>; })()}</main>}
    {notice && <div className="toast"><Check size={16} /> {notice}</div>}
  </div>;
}

// Seconds since the wait began; mounted only while busy, so each wait starts again at 0.
function BusySeconds() {
  const [s, setS] = useState(0);
  useEffect(() => { const id = setInterval(() => setS(v => v + 1), 1000); return () => clearInterval(id); }, []);
  return <span className="busySeconds">{s}초</span>;
}

// Public beta: a visitor's opinion goes to beta-data/events.jsonl, read on /admin.
function FeedbackDialog({ gameId, snapshot, onClose }: { gameId: string; snapshot?: { level: number; goal: string; log: string[] }; onClose: () => void }) {
  const [text, setText] = useState(''), [contact, setContact] = useState(''), [state, setState] = useState<'' | 'sending' | 'sent' | string>('');
  async function send() {
    setState('sending');
    const res = await fetch('/api/beta/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, contact, gameId, snapshot }) }).catch(() => null);
    setState(res?.ok ? 'sent' : (await res?.json().catch(() => null))?.error || '보내지 못했습니다. 잠시 후 다시 시도해 주세요.');
  }
  return <div className="feedbackBackdrop" onClick={onClose}><div className="feedbackDialog" role="dialog" aria-label="의견 보내기" onClick={e => e.stopPropagation()}>
    <h2>의견 보내기</h2>
    {state === 'sent' ? <><p>보내 주셔서 감사합니다!</p><button className="btn primary" onClick={onClose}>닫기</button></> : <>
      <textarea value={text} onChange={e => setText(e.target.value)} maxLength={2000} rows={6} placeholder="재미있던 점, 이상했던 점, 바라는 점을 자유롭게 적어 주세요." autoFocus />
      <input value={contact} onChange={e => setContact(e.target.value)} maxLength={100} placeholder="닉네임 또는 연락처 (선택)" />
      {state && state !== 'sending' && <p className="feedbackError">{state}</p>}
      <div className="feedbackActions"><button className="btn" onClick={onClose}>취소</button><button className="btn primary" onClick={() => void send()} disabled={!text.trim() || state === 'sending'}><Send size={15} /> {state === 'sending' ? '보내는 중…' : '보내기'}</button></div>
    </>}
  </div></div>;
}
