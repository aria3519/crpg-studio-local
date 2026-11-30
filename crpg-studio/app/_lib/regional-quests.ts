import type { Beat } from './quest-beats';
// Regional quests: stories and odd jobs tied to a place, apart from the main story.
// A 'story' quest opens by itself when the player is in its region (the GM stages the hook as a scene), and runs
// on beats like the main quest. A 'board' quest is picked from the guild board in a city.
// Steps work like main steps: each is done through its beats (quest-beats.ts), which only the game checks.

// region: words matched against the current map name, map pin name and scene heading (any one is enough).
// minRank: reputation rank needed: 0 무명, 1 신참 (100+), 2 알려진 자 (500+), 3 유명인 (2,000+), 4 영웅 (5,000+), 5 전설. minAct: story chapters open (chaptersOpen).
// after: id of a regional quest that has to be finished first.
// beats: how the step gets done (quest-beats.ts).
export type RegionStep = { q: string; beats: Beat[] };
export type RegionQuest = {
  id: string; genre: 'fantasy'; kind: 'story' | 'board';
  region: string[]; title: string; giver: string; hook: string;
  minRank?: number; minAct?: number; after?: string;
  // reward: the item the giver hands over when the story ends; the game gives it, the GM only narrates it.
  reward?: { name: string; kind: 'weapon' | 'armor' | 'accessory' | 'item'; grade: 0 | 1 | 2 | 3 | 4 | 5; desc: string };
  steps: RegionStep[];
};

export const REGION_QUESTS: RegionQuest[] = [
  // ── 정통 판타지 · 레븐홀트 ──
  { id: 'lv-sleepless-forest', genre: 'fantasy', kind: 'story', region: ['레븐홀트', '그림우드', '이끼골', '회색 탑'], title: '잠들지 않는 숲', giver: '브리아',
    hook: '모험가 길드 게시판 한가운데에 숲 가장자리 개척촌 이끼골의 주민 실종 수색 의뢰가 새로 붙는다.',
    steps: [
      { q: '엘프와 변경백가가 부딪치기 전에 사태 수습하기', beats: [
        { do: 'search', at: ['그림우드'], then: '개척촌 이끼골의 빈 집마다 저녁상이 그대로 차려져 있고, 문턱마다 검은 이끼가 손바닥 모양으로 번져 있다. 식탁마다 같은 사탕 포장지가 놓여 있다' },
        { do: 'talk', npc: '엘로이즈', at: ['그림우드'], then: '약초사 엘로이즈가 당신이 내민 사탕 포장지를 맡아 보고, 잠든 채 걷게 만드는 약초 냄새가 난다며 "사탕을 먹은 사람만 밤에 숲으로 걸어 나갔다"고 짚는다' },
        { do: 'search', at: ['그림우드'], then: '맨발 발자국들이 줄지어 숲 안쪽으로 이어지고 길가에 사탕 포장지가 떨어져 있다. 길가의 마물 사체에는 무언가에 쫓겨 온 상처가 있다: 마물들은 숲 심장부에서 도망쳐 나오는 중이다' },
        { do: 'talk', npc: '실바엘', at: ['그림우드'], then: '실종도 마물도 인간이 숲을 베어 낸 탓이라며 화살을 겨누던 실바엘이, 당신이 보여 준 발자국과 사탕 포장지를 보고 화살을 거둔다. 그러고는 변경백가의 영주 대리 레지나가 엘프 숲으로 정벌대를 보낼 채비를 하고 있다고 경고한다' },
        { do: 'choose', options: ['레지나에게 알려 숲 정벌을 멈추게 한다', '실바엘과 둘이서 발자국을 먼저 쫓는다'], then: '당신의 결정으로 엘프와 변경백가의 충돌이 미뤄지고, 발자국이 회색 탑 폐허 지하로 이어진다는 것이 드러난다' },
      ] },
      { q: '회색 탑 폐허 지하의 사교 의식 끊어 내기', beats: [
        { do: 'defeat', foe: '심연의 사도 광신도', at: ['회색 탑 폐허'], then: '의식을 치른 흔적이 남은 탑 지하에서 광신도들을 물리치자 의식이 끊기고, 비어 있는 우리마다 풀린 사슬과 사탕 포장지만 남는다: 끌려왔던 이들은 그 틈에 숲으로 달아났다' },
        { do: 'search', at: ['회색 탑 폐허'], then: '광신도가 품고 있던 숲 지도의 표식이 떠돌이 약장수 말라키아의 약상자 문양과 같다. 개척촌에서 사탕을 팔던 그 약장수다' },
        { do: 'choose', options: ['말라키아를 찾아가 정체를 떠본다', '엘로이즈와 해독제를 만들어 남은 주민부터 지킨다'], then: '당신이 고른 길로 말라키아가 숲 심장부 고목 아래로 숨어들었다는 것을 알아낸다' },
      ] },
      { q: '숲 심장부 고목 아래에서 말라키아의 의식 막기', beats: [
        { do: 'search', at: ['그림우드'], with: ['말라키아'], then: '숲 심장부 고목 아래에서 말라키아가 오래된 봉인을 갉아먹는 의식을 벌이다 정체를 드러내고, 의식이 무너지며 봉인 틈에서 촉수 마물이 기어 나온다' },
        { do: 'defeat', foe: '촉수 마물', at: ['그림우드'], with: ['말라키아'], then: '촉수 마물이 쓰러지자 봉인이 다시 가라앉고, 말라키아는 숲 너머로 달아난다' },
      ] },
    ] },
  { id: 'lv-nell-last-hunt', genre: 'fantasy', kind: 'story', region: ['레븐홀트', '그림우드'], title: '넬의 마지막 사냥', giver: '넬', minRank: 2,
    hook: '부러진 방패 여관 구석 자리에서 넬이 와이번의 독침 하나를 탁자에 내려놓고, 함께 사냥할 사람을 찾는다.',
    steps: [
      { q: '넬의 옛 파티가 몰살당한 날의 진실 듣기', beats: [
        { do: 'search', at: ['그림우드'], then: '협곡 바위틈에 몇 해 전 넬의 파티가 쓰던 부서진 방패와 활이 남아 있고, 바위의 발톱 자국과 독침이 와이번이 아직 협곡 위 둥지에 산다는 것을 알려 준다' },
        { do: 'talk', npc: '한나', at: ['부러진 방패 여관'], then: '한나가 그날 살아 돌아온 사람은 넬 하나였고, 넬이 그 뒤로 한 번도 그날 이야기를 하지 않았다고 말한다' },
        { do: 'talk', npc: '넬', at: ['그림우드'], then: '둥지로 오르는 밤, 넬이 그날 자신이 신호를 잘못 쏴서 와이번을 깨웠다고 털어놓는다' },
      ] },
      { q: '협곡 위 둥지의 와이번 사냥하기', beats: [
        { do: 'defeat', foe: '와이번', at: ['그림우드'], then: '새끼를 지키던 와이번이 쓰러지자 넬이 옛 동료들의 이름을 하나씩 부르며 화살을 바위에 꽂는다' },
      ] },
    ] },
  // The estate's own story, open from the first visit (user 2026-11-23): it was 에드리아's and opened only in chapter 1, so
  // 변경백가 영지 had nothing of its own and 레지나 filled the talk with the wolves of the knight's exam (박재유's run).
  { id: 'lv-cold-cellar', genre: 'fantasy', kind: 'story', region: ['변경백'], title: '성채 지하 냉실', giver: '레지나 발트',
    hook: '변경백가 성채의 병사들이 모두 변경 순찰에 나가, 영주 대리 레지나가 성채 일을 거들 바깥 일손을 구한다. 레지나는 변경백께서 몸이 편찮아 반년째 아무 앞에도 나서지 않으신다고만 말한다.',
    steps: [
      { q: '레지나를 도와 성채 살림 거들기', beats: [
        { do: 'talk', npc: '레지나 발트', at: ['변경백 성채', '변경백가 영지'], then: '레지나가 성채 일손이 모자란다며 창고와 부엌 정리를 맡기고, 변경백께서는 몸이 편찮으셔 누구도 뵐 수 없다고 못 박는다' },
        { do: 'search', at: ['변경백 성채', '변경백가 영지'], then: '성채 부엌에는 변경백에게 올린 식사가 매일 손도 대지 않은 채 내려와 쌓여 있고, 밤마다 지하로 내려가는 발자국은 영주 대리 레지나의 것 하나뿐이다' },
      ] },
      { q: '성채 지하 냉실 문 열기', beats: [
        { do: 'search', at: ['변경백 성채', '변경백가 영지'], then: '레지나만 가진 열쇠로 잠긴 지하 냉실 문틈으로 서리가 새어 나오고, 문을 열자 이미 숨진 변경백이 얼음 관에 누워 있다' },
        { do: 'talk', npc: '레지나 발트', at: ['변경백 성채', '변경백가 영지'], then: '냉실 앞을 막아선 레지나가 아버지의 죽음이 알려지면 왕실이 변경을 빼앗고 지원금을 끊을 거라며 비밀을 지켜 달라고 한다' },
      ] },
      { q: '변경백의 죽음을 어떻게 할지 레지나와 담판 짓기', beats: [
        { do: 'choose', options: ['에드리아에게 변경백의 죽음을 알린다', '레지나를 도와 영지 승계를 먼저 준비한다'], then: '결정에 따라 변경백의 죽음을 둘러싼 비밀이 다른 길로 흘러가고, 레지나는 당신을 다른 눈으로 보게 된다' },
      ] },
    ] },
  { id: 'lv-board-wolves', genre: 'fantasy', kind: 'board', region: ['레븐홀트'], title: '북문 밖 늑대 떼', giver: '브리아',
    hook: '의뢰: 북문 밖 개척지의 가축을 물어 가는 늑대 떼 퇴치. 보수는 골드로 지급.',
    steps: [{ q: '북문 밖 굶주린 늑대 무리 쫓아내기', beats: [
        { do: 'defeat', foe: '굶주린 늑대 무리', at: ['그림우드'], then: '개척지 울타리 밖을 맴돌던 늑대 무리를 쫓아내자 밤마다 가까워지던 울음소리가 멎는다' },
      ] }] },
  { id: 'lv-board-goblins', genre: 'fantasy', kind: 'board', region: ['레븐홀트'], title: '고블린 둥지', giver: '레지나 발트',
    hook: '의뢰: 숲 가장자리 고블린 둥지 소탕. 변경백가 부담, 보수 넉넉.',
    steps: [{ q: '그림우드 가장자리의 고블린 약탈대 소탕하기', beats: [
        { do: 'defeat', foe: '고블린 약탈대', at: ['그림우드'], then: '숲 가장자리 바위굴의 고블린 약탈대를 소탕하자, 굴 안쪽 벽에 숲 심장부 쪽에서 무언가에 쫓겨 온 듯한 긁힌 자국과 버려진 짐 꾸러미가 남아 있다' },
      ] }] },
  { id: 'lv-board-spider', genre: 'fantasy', kind: 'board', region: ['레븐홀트'], title: '질긴 거미줄', giver: '그리마 철망치', minRank: 1,
    reward: { name: '거미줄 감김 단검', kind: 'weapon', grade: 2, desc: '그리마가 거대 거미의 질긴 실을 손잡이에 감아 벼린 단검. 손에 착 감겨 미끄러지지 않는다.' },
    hook: '의뢰: 그림우드 거대 거미의 질긴 실을 구해 오면 무기를 벼려 드림. — 대장간',
    steps: [{ q: '그림우드의 거대 거미를 잡아 질긴 실 구해 오기', beats: [
        { do: 'defeat', foe: '거대 거미', at: ['그림우드'], then: '숲 그늘 깊은 곳의 거대 거미를 쓰러뜨리고 사람 키만 한 거미줄에서 질긴 실을 감아 거둔다' },
        { do: 'talk', npc: '그리마 철망치', at: ['대장간', '철망치 씨족 본거지'], then: '그리마가 거미 실을 손끝으로 튕겨 보고 흡족하게 웃더니, 그 실을 감아 벼린 거미줄 감김 단검을 당신 손에 쥐여 준다' },
      ] }] },
  { id: 'lv-board-troll', genre: 'fantasy', kind: 'board', region: ['레븐홀트'], title: '숲길의 트롤', giver: '에드리아 하르트', minRank: 2,
    hook: '의뢰: 북쪽 숲길을 막고 순찰병을 습격한 트롤 토벌. 변경 기사단 발주.',
    steps: [{ q: '북쪽 숲길을 막은 숲 트롤 토벌하기', beats: [
        { do: 'defeat', foe: '숲 트롤', at: ['그림우드'], then: '상처가 금세 아물던 숲 트롤이 마침내 쓰러지고 북쪽 숲길이 다시 열린다' },
      ] }] },

  // ── 정통 판타지 · 아스테라 ──
  { id: 'as-feast-poison', genre: 'fantasy', kind: 'story', region: ['아스테라', '태양 대신전', '왕궁', '밑동네', '밑동네'], title: '축일의 독배', giver: '세라핀',
    hook: '태양 축일 연회에서 축배를 마신 제2왕녀 테오도라가 쓰러지고, 잔을 나르던 신전 시녀 이졸데가 사라진다.',
    steps: [
      { q: '이졸데를 노리는 사교의 자객 막기', beats: [
        { do: 'search', at: ['왕궁', '태양 대신전'], then: '연회장에 깨진 잔, 은빛 머리핀, 축배를 따른 성수병이 남아 있고 왕녀는 목숨을 건진다. 같은 시각 태양 대신전 성유물 보관실의 자물쇠가 열려 성유물 하나가 사라졌다: 독배는 눈을 돌리기 위한 소동이었다' },
        { do: 'talk', npc: '카시아', at: ['밑동네', '밑동네'], pay: 5, then: '밑동네를 쥔 그림자 손의 카시아가 값을 받고, 은빛 머리핀을 꽂은 시녀가 자기 구역의 빈 창고에 숨어들었다고 알려 준다' },
        { do: 'search', at: ['밑동네', '밑동네'], with: ['이졸데'], then: '카시아가 짚어 준 빈 창고에서 성유물 없이 겁에 질린 이졸데를 찾아낸다' },
        { do: 'talk', npc: '이졸데', at: ['밑동네', '밑동네'], then: '성수병의 독에서 나는 낯선 단내를 묻자, 이졸데가 심연의 사도 사제 말라키아의 명으로 독을 넣고 성유물을 빼돌렸으며 이제 사교를 떠나고 싶다고 털어놓는다' },
        { do: 'defeat', foe: '심연의 사도 광신도', at: ['밑동네', '밑동네'], then: '배신자를 처단하러 창고를 덮친 광신도들을 물리친다' },
        { do: 'choose', options: ['이졸데를 세라핀에게 맡겨 신전의 보호를 받게 한다', '이졸데를 앞세워 사교 제단까지 길을 안내받는다'], then: '이졸데가 성유물은 옛 왕조 지하 묘지의 사교 제단으로 옮겨졌다고 털어놓는다' },
      ] },
      { q: '광신도들의 제단에서 빼앗긴 성유물 되찾기', beats: [
        { do: 'defeat', foe: '망령 기사', at: ['옛 왕조 지하 묘지'], then: '광신도들이 성유물로 깨운 옛 기사의 망령을 쓰러뜨리고 제단에서 성유물을 되찾는다' },
        { do: 'choose', options: ['오르벨라에게 이졸데의 죄를 덮어 달라고 청한다', '이졸데가 저지른 일을 그대로 알린다'], then: '성유물을 받아 든 대신관 오르벨라가 당신의 말대로 이졸데를 처분한다' },
      ] },
    ] },
  { id: 'as-false-relic', genre: 'fantasy', kind: 'story', region: ['아스테라', '태양 대신전'], title: '가짜 성유물', giver: '오르벨라', after: 'as-feast-poison',
    hook: '되찾은 성유물을 살피던 대신관 오르벨라가 사람들을 물리고, 마탑의 감정 요청을 막아 달라고 은밀히 부탁한다.',
    steps: [
      { q: '밑동네 위조 공방에서 진품의 행방 찾기', beats: [
        { do: 'talk', npc: '오르벨라', at: ['태양 대신전', '태양 대신전'], then: '마탑이 축일 사건을 핑계로 성유물 전부를 감정하겠다는 공문을 보냈다며, 오르벨라가 신전 성유물 일부는 오래전부터 가짜이고 진품은 흉년에 몰래 팔아 구호에 썼다고 털어놓는다. 가짜는 밑동네 은세공 공방에 몰래 맡겨 만들었다고 한다' },
        { do: 'search', at: ['밑동네', '밑동네'], then: '가짜를 만든 밑동네 은세공 공방의 장부에서 진품을 사 간 표식을 찾는다: 금저울 상회의 저울 문양이다' },
        { do: 'talk', npc: '오틸리에 마른', at: ['왕도 대시장'], then: '금저울 상회 대리인 오틸리에가 진품은 상회 금고에 있다고 인정하고, 되돌려 주는 값으로 큰돈이나 그만한 공을 요구한다' },
      ] },
      { q: '가짜 성유물의 비밀을 덮을지 밝힐지 정하기', beats: [
        { do: 'choose', options: ['진품을 되찾아 몰래 바꿔 놓는다', '가짜 성유물의 사실을 세상에 밝힌다'], then: '선택에 따라 오틸리에와 값을 맞춰 받아 낸 진품으로 몰래 바꿔 놓아 교단의 권위가 조용히 지켜지거나, 오르벨라가 물러나며 교단이 거짓을 바로잡는다' },
      ] },
    ] },
  { id: 'as-duel-proxy', genre: 'fantasy', kind: 'story', region: ['아스테라', '왕궁', '은잔'], title: '결투 대리인', giver: '테오도라', minRank: 1,
    hook: '제2왕녀 테오도라가 자기 편 하급 귀족의 명예 결투에 나설 대리인을 찾는다며 당신을 부른다.',
    steps: [
      { q: '왕궁 외성 결투장에서 명예 결투 치르기', beats: [
        { do: 'talk', npc: '우르술라', at: ['은잔 여관'], then: '상대 대리인은 대공 아우렐리아 쪽에 고용된 붉은 늑대 용병단장 우르술라다. 은잔 여관에서 술잔을 기울이던 그녀가, 대공 아우렐리아가 칼날을 튕겨 내는 마탑제 수호 반지를 끼라고 건넸다며 반지를 탁자에 굴린다' },
        { do: 'choose', options: ['반지의 속임수를 결투장에서 폭로한다', '우르술라를 설득해 반지 없이 정정당당히 겨룬다'], then: '당신의 결정대로 반지의 일이 정리되고, 왕궁 외성 결투장에서 우르술라와 마주 선다' },
        // The step is a duel, so it is fought: the choice used to say "you win" and the duel never happened (review 2026-11-26).
        { do: 'defeat', foe: '우르술라', at: ['왕궁 외성', '왕궁'], then: '우르술라가 칼을 내려놓으며 결투가 당신의 승리로 끝나고, 대공 쪽 하급 귀족이 명예를 잃는다', lose: '우르술라의 칼끝이 당신 목 앞에서 멈추며 결투는 지고 말지만, 끝까지 물러서지 않은 당신을 보고 관중이 술렁인다' },
        { do: 'talk', npc: '테오도라', at: ['왕궁 외성', '왕궁'], then: '결투를 지켜본 테오도라가 그 결과를 두고 당신에게 빚을 졌다며 웃는다' },
      ] },
    ] },
  { id: 'as-board-ghoul', genre: 'fantasy', kind: 'board', region: ['아스테라'], title: '묘지의 구울', giver: '오르벨라',
    hook: '의뢰: 옛 왕조 지하 묘지에서 올라와 성묘객을 해치는 구울 퇴치. 태양교단 발주.',
    steps: [{ q: '성묘객을 덮치는 묘지 입구 구울 퇴치하기', beats: [
        { do: 'defeat', foe: '구울', at: ['옛 왕조 지하 묘지'], then: '묘지 입구 계단에서 성묘객을 해치던 구울이 쓰러지고, 사람들이 다시 묘지를 오갈 수 있게 된다' },
      ] }] },
  { id: 'as-board-thugs', genre: 'fantasy', kind: 'board', region: ['아스테라'], title: '대시장 뒷골목 정리', giver: '카시아',
    hook: '의뢰: 대시장 뒷골목에서 상인들을 뜯는 패거리 정리. 의뢰인 이름은 묻지 말 것.',
    steps: [{ q: '왕도 대시장 뒷골목 불량배 소탕하기', beats: [
        { do: 'defeat', foe: '뒷골목 불량배', at: ['왕도 대시장'], then: '자릿세를 걷던 몽둥이 패거리가 흩어지고, 덧문을 내렸던 노점들이 다시 문을 연다' },
      ] }] },
  { id: 'as-board-familiar', genre: 'fantasy', kind: 'board', region: ['아스테라'], title: '사라진 사역마', giver: '리오네 아스크',
    hook: '의뢰: 검은 고양이 사역마를 찾아 주실 분. 다치지 않게 데려오면 사례함. — 마탑 3서클 리오네',
    steps: [{ q: '리오네의 고양이 사역마 찾아오기', beats: [
        { do: 'search', at: ['밑동네', '밑동네'], then: '밑동네 지붕 위에서 누군가에게 쫓기던 검은 고양이 사역마를 붙잡는다' },
        { do: 'defeat', foe: '뒷골목 불량배', at: ['밑동네', '밑동네'], then: '고양이 눈에 남은 기억을 노리던 소매치기 패를 물리치고 사역마를 무사히 품에 안는다' },
        // Brought back, as the name says (it ended in 밑동네 with the cat still in the hero's arms).
        { do: 'talk', npc: '리오네 아스크', at: ['마탑 본탑'], then: '사역마를 받아 든 리오네가 고양이 눈을 들여다보더니, 쫓아온 자들의 얼굴까지 고스란히 남았다며 고맙다고 한다' },
      ] }] },
  { id: 'as-board-rats', genre: 'fantasy', kind: 'board', region: ['아스테라'], title: '하수로의 쥐 떼', giver: '세라핀',
    hook: '의뢰: 밑동네 하수로에서 사람을 무는 큰 쥐 떼의 원인 조사. 태양교단 구호소 발주.',
    steps: [{ q: '밑동네 하수로의 쥐 떼 원인 찾기', beats: [
        { do: 'search', at: ['밑동네', '밑동네'], then: '하수로의 쥐들이 개만큼 커져 사람을 문다. 원인은 연금술 공방이 몰래 버린 초록 폐수다' },
        { do: 'search', at: ['밑동네', '밑동네'], then: '폐수가 흘러드는 배수구를 막자 쥐 떼가 잦아든다' },
      ] }] },

  // ── 정통 판타지 · 사레타 ──
  { id: 'sa-sunken-vault', genre: 'fantasy', kind: 'story', region: ['사레타', '부두', '선창', '등대', '산호 동굴'], title: '침몰한 금고선', giver: '오틸리에 마른',
    hook: '7번 부두 기둥마다, 사흘 전 잔잔한 바다에서 가라앉은 금저울 상회 배의 인양 인부 모집 공고가 붙는다.',
    steps: [
      { q: '사흘 전 상회 배 침몰과 상회의 입막음 알아내기', beats: [
        // The step is named for the sailors, so it ends only after one of them talks (4th test T126: it closed on 오틸리에's
        // hush while no sailor was ever met).
        { do: 'talk', npc: '바레나', at: ['7번 부두', '항구 선창'], then: '침몰한 배의 선원들을 건져 올린 검은 돛 선장 바레나가, 그날 자기 배가 바로 곁에 있었다며 잔잔하던 바다가 상회 배를 끌어당겼고 물속에서 노랫소리가 들렸다고 털어놓는다. 건져 올린 선원들은 상회 사람들 눈을 피해 갈매기 둥지 여관 뒷방에 숨어 지낸다고 한다' },
        { do: 'search', at: ['갈매기 둥지 여관'], then: '여관 뒷방은 비어 있고, 흐트러진 침상 옆에 금저울 상회 인장이 찍힌 묵직한 돈주머니와 "침몰 이야기는 입 밖에 내지 마라"는 쪽지가 놓여 있다: 상회가 먼저 다녀가 선원들의 입을 막고 내보낸 것이다' },
        { do: 'talk', npc: '오틸리에 마른', at: ['7번 부두', '항구 선창', '갈매기 둥지 여관'], then: '상회 대리인 오틸리에가 선원들 입은 이미 돈으로 막아 두었다며, 당신에게도 침몰 이야기는 퍼뜨리지 말고 조용히 일만 하라고 웃는다. 그러면서도 출항 전날 밤 실은 짐 이야기만 나오면 말을 돌린다' },
      ] },
      { q: '출항 전날 몰래 실린 궤짝을 보낸 자 알아내기', beats: [
        { do: 'search', at: ['7번 부두', '항구 선창'], then: '배가 출항 전날 밤 장부에 없는 무거운 궤짝 하나를 몰래 실었다는 사실이 드러난다' },
        { do: 'talk', npc: '핍', at: ['소금 골목'], pay: 3, then: '정보통 핍이 값을 받고, 궤짝을 나른 일꾼들의 품삯을 낸 사람이 레븐홀트에서 내려온 떠돌이 약장수 말라키아였고 그 소매에 심연의 사도 문양이 있었다고 알려 준다' },
      ] },
      { q: '침몰선 금고실에 잠수해 들어가기', beats: [
        { do: 'choose', options: ['바레나와 손잡고 검은 돛의 배로 침몰선에 간다', '산호 동굴 해안의 바닷길로 혼자 먼저 들어간다'], then: '바레나도 침몰선을 노리고 있지만, 당신은 고른 길로 침몰선을 향한다' },
        { do: 'search', at: ['산호 동굴 해안', '항구 선창'], then: '침몰선 금고실에 들어가자 보물 상자와 함께 쇠사슬에 묶여 낮게 노래하는 석관 하나가 있다' },
      ] },
      { q: '건져 올린 석관을 노린 광신도 물리치기', beats: [
        { do: 'defeat', foe: '심연의 사도 광신도', at: ['7번 부두', '항구 선창'], with: ['오틸리에 마른'], then: '석관을 빼앗으러 부두를 덮친 광신도들을 물리친다. 혼란 속에 떨어진 오틸리에의 장부에서 상회가 해적에게 몰래 보호비를 내 왔다는 사실이 드러난다' },
        { do: 'choose', options: ['장부를 오틸리에에게 돌려주고 빚을 지운다', '장부를 바레나에게 넘겨 상회의 콧대를 꺾는다'], then: '당신의 결정으로 상회와 검은 돛 사이의 셈이 달라진다. 그 셈을 치르는 사이 살아남은 광신도들이 부두의 석관을 빼돌려 바닷길로 가라앉은 등대 쪽으로 사라진다' },
      ] },
      { q: '가라앉은 등대에서 석관을 여는 의식 막기', beats: [
        { do: 'reach', at: ['가라앉은 등대'], then: '광신도들이 석관을 가라앉은 등대로 옮겨 사슬을 풀려 하고, 의식이 무너지며 석관의 노래에 이끌린 바다뱀이 등대를 휘감는다' },
        { do: 'defeat', foe: '바다뱀', at: ['가라앉은 등대'], then: '바다뱀이 쓰러지고, 석관은 파도의 성소에 맡겨진다' },
      ] },
    ] },
  { id: 'sa-pip-sister', genre: 'fantasy', kind: 'story', region: ['사레타', '소금 골목', '산호 동굴'], title: '핍의 동생', giver: '핍', minRank: 1,
    hook: '소매치기 핍이 사교 표식이 찍힌 쪽지를 움켜쥔 채, 동생 몸값을 당장 가져오라는 협박을 받았다며 도움을 청한다.',
    steps: [
      { q: '산호 동굴 해안의 사교 은신처 무너뜨리기', beats: [
        { do: 'search', at: ['소금 골목'], then: '쪽지의 문양은 심연의 사도의 것이고, 소금 골목 생선 창고를 통해 쪽지가 오갔다. 창고 장부에 아이 몸집만 한 짐을 작은 배에 실어 산호 동굴 쪽으로 보낸 날짜들이 적혀 있다' },
        { do: 'defeat', foe: '심연의 사도 광신도', at: ['산호 동굴 해안'], then: '밀물이 드는 동굴 안쪽의 은신처를 지키던 광신도들을 물리치자, 빈 우리 너머 바위틈 출구가 바다 쪽으로 열려 있다' },
        { do: 'talk', npc: '핍', at: ['산호 동굴 해안', '소금 골목'], then: '바위틈 출구로 빠져나온 동생을 바닷가에서 찾았다며, 핍이 평생 빚을 졌다고 말한다' },
      ] },
    ] },
  { id: 'sa-board-merman', genre: 'fantasy', kind: 'board', region: ['사레타'], title: '해안의 머맨', giver: '바레나',
    hook: '의뢰: 산호 동굴 해안에서 어선을 터는 머맨 떼를 쫓아낼 사람. 보수는 현금.',
    steps: [{ q: '산호 동굴 해안의 머맨 약탈자 쫓아내기', beats: [
        { do: 'defeat', foe: '머맨 약탈자', at: ['산호 동굴 해안'], then: '밀물 때마다 올라오던 머맨 약탈자들을 쫓아내자 뒤집혀 있던 어선들이 다시 해안에 닿는다' },
      ] }] },
  { id: 'sa-board-thugs', genre: 'fantasy', kind: 'board', region: ['사레타'], title: '소금 골목 정리', giver: '카시아',
    hook: '의뢰: 소금 골목에서 부두 노동자들 품삯을 뜯는 패거리 정리.',
    steps: [{ q: '품삯 날 소금 골목 어귀를 막는 몽둥이 패거리 쫓아내기', beats: [
        { do: 'defeat', foe: '뒷골목 불량배', at: ['소금 골목'], then: '골목 어귀를 막던 몽둥이 패거리가 흩어지고, 길바닥에 그들이 뜯어 간 품삯 주머니들이 떨어져 있다' },
      ] }] },
  { id: 'sa-board-serpent', genre: 'fantasy', kind: 'board', region: ['사레타'], title: '항로의 바다뱀', giver: '바레나', minRank: 2,
    hook: '의뢰: 사레타 앞 항로에서 배를 휘감는 바다뱀 사냥. 배는 검은 돛이 댐.',
    steps: [{ q: '사레타 앞 항로를 막은 바다뱀 사냥하기', beats: [
        { do: 'defeat', foe: '바다뱀', at: ['가라앉은 등대', '7번 부두'], then: '항로를 휘감던 바다뱀이 쓰러지고 배들이 다시 사레타 앞 항로를 오간다' },
      ] }] },
  { id: 'sa-board-bounty', genre: 'fantasy', kind: 'board', region: ['사레타'], title: '현상금 사냥', giver: '카시아', minRank: 2,
    hook: '현상 수배: 항구에 숨어든 청부 암살자. 산 채로 데려오면 두 배.',
    steps: [{ q: '사레타에 숨어든 청부 암살자 잡기', beats: [
        { do: 'search', at: ['갈매기 둥지 여관'], then: '카시아가 짚어 준 갈매기 둥지 여관 다락방에서, 사흘째 내려오지 않던 청부 암살자가 창문으로 달아나려 한다' },
        { do: 'defeat', foe: '청부 암살자', at: ['갈매기 둥지 여관', '사레타'], then: '붙잡힌 암살자는 누명이라고 주장하지만, 품에서 청부 계약서가 나온다' },
      ] }] },

  // ── 정통 판타지 · 세계 지도 ──
  { id: 'w-silverleaf', genre: 'fantasy', kind: 'story', region: ['은엽 숲', '은엽'], title: '시드는 정령나무', giver: '실바엘', minRank: 1,
    hook: '숲 경계에서 실바엘이 화살을 겨눈 채, 숲의 정령나무가 시들고 있으니 인간의 손을 한 번만 빌리겠다고 한다.',
    steps: [
      { q: '정령나무가 시드는 원인 찾기', beats: [
        { do: 'search', at: ['은엽 숲'], then: '정령나무 뿌리 둘레에 거대 거미들의 알집이 뒤엉켜 있다. 알집 곁, 숲을 두른 결계 한 자락이 갈라져 있다' },
        { do: 'talk', npc: '실바엘', at: ['은엽 숲'], then: '당신이 결계가 갈라진 자리를 짚자, 실바엘이 인간이 숲을 넘보지 못하게 결계를 혼자 손보다 뿌리를 다쳤다고 털어놓는다: 거미들은 약해진 결계 틈으로 들어왔다' },
      ] },
      { q: '정령나무 뿌리의 거대 거미 둥지 불태우기', beats: [
        { do: 'defeat', foe: '거대 거미', at: ['은엽 숲'], then: '알집을 지키던 거대 거미들을 쓰러뜨리고 둥지를 불태우자 정령나무에 새잎이 돋는다' },
        { do: 'choose', options: ['실바엘의 실수를 비밀로 지켜 준다', '엘프들에게 사실대로 알리라고 실바엘을 설득한다'], then: '당신의 결정에 따라 실바엘이 당신을 숲의 손님으로 맞는다' },
      ] },
    ] },
  { id: 'w-rune-hammer', genre: 'fantasy', kind: 'story', region: ['철망치', '대장간'], title: '잃어버린 룬 망치', giver: '그리마 철망치',
    reward: { name: '철망치 룬 장검', kind: 'weapon', grade: 3, desc: '되찾은 룬 망치로 그리마가 벼린 장검. 칼날에 철망치 씨족의 룬이 새겨져 있다.' },
    hook: '대장간에서 그리마가 씨족의 룬 망치 없이는 제대로 된 칼을 벼릴 수 없다며 모루를 내리친다.',
    steps: [
      { q: '진흙 골목 노름판에서 룬 망치 되찾기', beats: [
        { do: 'talk', npc: '그리마 철망치', at: ['철망치 씨족 본거지', '대장간'], then: '망치를 도둑맞았다던 그리마가, 당신이 앞뒤가 안 맞는 말을 짚자 레븐홀트 진흙 골목 노름판에서 망치를 걸고 졌다고 털어놓는다' },
        { do: 'talk', npc: '카시아', at: ['진흙 골목'], then: '노름판을 쥔 그림자 손의 카시아가 망치를 판돈으로 다시 걸 테니 이겨 보라고 한다' },
        { do: 'choose', options: ['카시아와 판을 벌여 망치를 따낸다', '판을 엎고 망치를 힘으로 되찾는다'], then: '당신이 고른 대로 판이 끝나고, 성난 노름판 불량배들이 덤벼든다' },
        { do: 'defeat', foe: '뒷골목 불량배', at: ['진흙 골목'], then: '덤벼든 노름판 불량배들을 물리치고 룬 망치를 되찾는다' },
        { do: 'talk', npc: '그리마 철망치', at: ['철망치 씨족 본거지', '대장간'], then: '망치를 받아 든 그리마가 밤새 모루를 두드려, 씨족 룬이 새겨진 장검 한 자루를 당신 손에 쥐여 준다' },
      ] },
    ] },
  { id: 'w-shadow-woods', genre: 'fantasy', kind: 'story', region: ['그림자 숲'], title: '그림자 숲의 금고털이', giver: '카시아', minRank: 2,
    hook: '카시아가 조직의 금고를 털어 그림자 숲 거점으로 숨어든 청부 암살자를 잡아 달라고 은밀히 의뢰한다.',
    steps: [
      { q: '매복한 청부 암살자를 처치하고 금고 되찾기', beats: [
        { do: 'search', at: ['그림자 숲의 거점'], then: '거점 오두막들은 비어 있고, 비틀어 연 금고 자물쇠와 숲길로 이어진 발자국만 남아 있다. 금고를 턴 청부 암살자가 그림자 손의 추격을 끊으려고 숲길에 매복을 깔아 두었다' },
        { do: 'defeat', foe: '청부 암살자', at: ['그림자 숲의 거점'], then: '숲길에서 기습한 청부 암살자를 쓰러뜨리고 금고를 되찾는다' },
        { do: 'talk', npc: '카시아', at: ['그림자 숲의 거점', '밑동네', '밑동네'], then: '금고를 받아 든 카시아가 그림자 손의 손님으로 당신을 대접한다' },
      ] },
    ] },
  { id: 'w-abyss-sanctum', genre: 'fantasy', kind: 'story', region: ['심연의 사도 성역', '성역', '태양교단 총본산'], title: '심연의 성역', giver: '세라핀', minAct: 2, after: 'lv-sleepless-forest',
    hook: '세라핀이 숲에서 달아난 말라키아가 북쪽 심연의 사도 성역으로 숨어들었다는 첩보를 들고 찾아온다.',
    steps: [
      { q: '심연의 사도 성역에 잠입하기', beats: [
        { do: 'reach', at: ['심연의 사도 성역'], then: '성역 입구는 순례자로 위장한 광신도들이 지키고, 안쪽에서 차갑고 검은 기운이 새어 나온다' },
        { do: 'search', at: ['심연의 사도 성역'], then: '성역 깊은 곳 제단에 여러 도시에서 모은 제물 명단이 쌓여 있다: 여러 도시에서 벌어진 실종과 사건이 모두 이곳의 지시였다' },
      ] },
      { q: '성역 제단에서 말라키아와 결판 짓기', beats: [
        { do: 'defeat', foe: '심연의 하수인', at: ['심연의 사도 성역'], then: '말라키아가 제단의 문을 열어 불러낸 심연의 하수인들을 쓰러뜨린다' },
        { do: 'defeat', foe: '말라키아', at: ['심연의 사도 성역'], then: '말라키아가 쓰러지자 성역의 문이 닫히고 사교는 흩어진다' },
      ] },
    ] },
];
