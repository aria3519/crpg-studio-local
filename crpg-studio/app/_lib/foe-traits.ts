// What sets one foe apart from another of the same level (user 2026-12-01: a troll, a wyvern and a wolf pack at Lv.82
// all had 817 health, 383 attack, 115 defense). build shapes its numbers (enemyStats), skill is its own fighting trick
// (enemySkill, from 영웅 grade up); both read from what the foe is.
//   tough   more health, softer blows
//   fierce  harder blows, less health
//   swift   harder to hit and quicker to land, a little less of both
import type { SkillId } from './items';
export type FoeBuild = 'tough' | 'fierce' | 'swift';
const TRAITS: Record<string, [FoeBuild, SkillId]> = {
  '굶주린 늑대 무리': ['swift', 'double'], '고블린 약탈대': ['swift', 'double'], '거대 거미': ['swift', 'keen'],
  '다이어울프 우두머리': ['fierce', 'double'], '숲 트롤': ['tough', 'regen'], '해골 병사': ['tough', 'guard'], '구울': ['fierce', 'lifesteal'],
  '망령 기사': ['fierce', 'keen'], '머맨 약탈자': ['swift', 'double'], '바다뱀': ['tough', 'lifesteal'], '심연의 하수인': ['swift', 'lifesteal'],
  '촉수 마물': ['tough', 'regen'], '심연의 사도 광신도': ['fierce', 'lifesteal'], '뒷골목 불량배': ['swift', 'double'], '청부 암살자': ['swift', 'keen'],
  '와이번': ['fierce', 'keen'], '고대 고룡': ['tough', 'lifesteal'], '홍염의 패왕': ['fierce', 'keen'], '마왕': ['swift', 'double'],
  '산적 두목': ['fierce', 'double'], '마왕군 척후대': ['swift', 'double'], '마왕군 장군': ['fierce', 'keen'], '흑철 기사': ['tough', 'guard'],
  '홍염 마인': ['fierce', 'thorns'],
};
export const foeTraits = (name: string): { build: FoeBuild; skill: SkillId } | undefined => { const t = TRAITS[name.trim()]; return t && { build: t[0], skill: t[1] }; };
// [health, damage, defense (+to be hit), accuracy]: each build's health × damage stays near 1, so a build changes how the
// fight goes more than how hard it is.
export const BUILD_SHAPE: Record<FoeBuild, [number, number, number, number]> = { tough: [1.35, 0.78, 0, 0], fierce: [0.8, 1.3, 0, 1], swift: [0.88, 0.92, 2, 2] };
