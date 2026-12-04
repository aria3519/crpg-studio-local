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
Cloudflare Workers에서 돌아갑니다 (T46, 2026-12-04). PC를 꺼도 열립니다.
- `npm run cf:deploy`: 빌드(OpenNext)하고 Cloudflare에 올립니다. 빌드가 `.next`를 쓰므로 `npm run dev`는 끄고 합니다.
- `npm run cf:secrets`: `.env.local`의 키를 Worker 비밀값으로 넣습니다 (키가 바뀌었을 때).
- `npm run cf:upload`: `saves/`와 `beta-data/`를 R2에 올립니다. 처음 옮길 때 한 번만 썼습니다 (지금은 R2가 원본).
- 저장은 R2 버킷 `crpg-studio` (`app/_lib/store.ts`). PC의 `npm run dev`는 지금처럼 `saves/`, `beta-data/` 파일을 씁니다.
- 관리 화면: https://crpgstudio.com/admin (Cloudflare Access, 등록한 이메일만). 사람 추가는 Zero Trust → Access → 정책 `나만`.
- 누군가 베타에서 테스트 중일 때는 다시 배포하지 않습니다.
- 예전 방식(`npm run beta`, `beta-start.cmd`, cloudflared 터널)은 더 쓰지 않습니다.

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
