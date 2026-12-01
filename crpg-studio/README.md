# CRPG Studio

AI가 장면을 쓰는 텍스트 CRPG입니다. 제작 화면과 플레이 화면이 있는 Next.js 앱입니다.

## 실행
```powershell
npm install
Copy-Item .env.example .env.local   # OPENAI_API_KEY를 넣습니다 (호출마다 요금이 듭니다)
npm run dev                         # http://localhost:3000
```

## 테스트 (AI 호출 없음, 무료)
```powershell
npx tsc --noEmit -p .   # 타입 오류 0개여야 합니다
npm test                # 기록된 턴을 다시 돌리고, 장면 AI 지시문이 바뀌었는지 확인합니다
npm run test:update     # 지시문이나 결과를 일부러 바꿨을 때 기준값을 새로 저장합니다
```

## 공개 베타 (https://crpgstudio.com)
- `npm run beta`: 3001번 포트의 이전 서버를 끄고, 빌드(.next-beta)하고, 다시 켭니다.
- `npm run beta:start`: 다시 빌드하지 않고 마지막 빌드로 켭니다.
- `beta-start.cmd`: 서버와 cloudflared 터널을 함께 켭니다.
- 누군가 베타에서 테스트 중일 때는 다시 배포하지 않습니다.
- 방문자 기록은 `beta-data/`에, 관리 화면은 로컬의 `/admin`에 있습니다.

## 폴더
| 폴더 | 내용 |
|---|---|
| `app/page.tsx` | 플레이 화면 (장면 요청, 이동, 대화, 전투) |
| `app/_lib/game/` | 게임 규칙: `core.ts`(상태와 규칙), `turn.ts`(장면 AI 응답을 세션에 반영), `gm-contract.ts` |
| `app/api/gm/` | 장면 AI 서버: `_lib/prompt-writer.ts`(지시문), `parse.ts`(태그 읽기), `checks.ts`(값 확인) |
| `app/_lib/` | 세계 데이터: `prologues.ts`(메인 이야기), `regional-quests.ts`, `quest-beats.ts`, `monsters.ts` |
| `tests/` | 무료 테스트와 기록된 턴 (`fixtures/`) |
| `docs/` | 작업 목록, 판단 목록, 이야기 초안 |
| `saves/`, `beta-data/` | 로컬 저장과 베타 기록 (git에 올리지 않음) |

## 작업 문서
- `docs/tasks.md`: 할 일 전체
- `docs/decisions.md`: 이야기 판단을 누가 하는지 (장면 AI 또는 게임)
- `CLAUDE.md`: 작업 규칙
