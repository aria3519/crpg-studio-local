// How a quest step is prepared: a short list of beats, in order, each one a thing that can happen in the story and what it
// brings. They are material for the scene AI (goalPath, storyFights): whether and how a beat happened is the writer's
// [단계 완료: 줄 | 실제로는: …], and a goal closes only by its [끝남] (user 2026-12-01). The game only keeps the record.
//   talk    the player talks with npc (talk mode), at a place if given. then: what the npc says or does. A price is not
//           set here: the writer names it from now.prices and its [골드] is what moves (G57). accept: the line that carries it out,
//           knowing only what the player has heard so far.
//   defeat  the player beats foe, at a place if given. The writer brings the foe on ([전투:], storyFights); the game fights it.
//   reach   the player is at the place. then: what they find on arriving.
//   search  the player does something at the place (an action, not just arriving). then: what turns up.
//   choose  the player picks one of options (shown as the choices). then: what follows, whichever was picked.
// at lists words of the place (a map pin like 그림우드, or a place in a city like 북문 초소); any one matching counts.
// 와/과 by the name's last syllable (core's josa would import core here, which imports this file).
const withJosa = (w: string) => { const c = w.trim().charCodeAt(w.trim().length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '과' : '와'; };
export type Beat =
  | { do: 'talk'; npc: string; at?: string[]; accept?: string; then: string }
  // lose: a duel with a person the hero may lose (a bout, HP 1): what follows then, from who they are. Either outcome moves the story.
  // with: the cast members the step puts at its place (카시아 in the 진흙 골목 store): they are there while it waits.
  | { do: 'defeat'; foe: string; at?: string[]; then: string; lose?: string; with?: string[] }
  | { do: 'reach'; at: string[]; then: string; with?: string[] }
  // seal: the share of the final boss's health its ritual takes off once this line is done (sealCut); a story with seal lines
  // has its boss come out only after all of them (bossWaits).
  | { do: 'search'; at: string[]; then: string; with?: string[]; seal?: number }
  | { do: 'choose'; options: string[]; then: string };

// What the player has to do next, in words for the GM and the quest log.
export const beatGoal = (b: Beat): string => {
  const where = 'at' in b && b.at?.length ? b.at[0] : '';
  switch (b.do) {
    case 'talk': return `${where ? `${where}에서 ` : ''}${b.npc}${withJosa(b.npc)} 이야기하기`;
    case 'defeat': return `${where ? `${where}에서 ` : ''}${b.foe} 쓰러뜨리기`;
    case 'reach': return `${where}(으)로 가기`;
    case 'search': return `${where}에서 살펴보기`;
    case 'choose': return `결정하기: ${b.options.join(' / ')}`;
  }
};
