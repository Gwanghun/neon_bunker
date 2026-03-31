---
name: neon-bunker-orchestrator
description: "Neon Bunker 1989 게임 개발을 조율하는 오케스트레이터. 게임 엔진 구축 → AI 시스템 통합 → QA 검증을 순차적으로 실행한다. '게임 만들어줘', '네온 벙커 개발', 'Neon Bunker 빌드', '레트로 슈팅 게임 구현' 요청 시 이 스킬을 사용할 것."
---

# Neon Bunker 1989 Orchestrator

웨이브 아레나 슈터 "Neon Bunker 1989"의 전체 개발을 조율하는 통합 스킬.

## 실행 모드: 서브 에이전트 (파이프라인)

## 에이전트 구성

| 에이전트 | subagent_type | 역할 | 스킬 | 출력 |
|---------|--------------|------|------|------|
| game-core-dev | game-core-dev | 게임 엔진/엔티티/에셋 | game-engine | src/ 코어 코드 |
| game-ai-dev | game-ai-dev | AI 시스템/웨이브 관리 | game-ai-system | src/ai/ + 연동 |
| game-qa | game-qa | 통합 검증/버그 수정 | — | 수정된 코드 + QA 보고서 |

## 워크플로우

### Phase 1: 준비

1. 프로젝트 디렉토리 확인 — `/Users/hooeni/SideWorkspace/game/`
2. 작업 디렉토리에 `_workspace/` 생성
3. Vite 프로젝트 초기화:
   ```bash
   npm create vite@latest . -- --template vanilla
   npm install howler
   ```
4. 기본 디렉토리 구조 생성:
   ```bash
   mkdir -p src/{engine,entities,systems,ai,assets,config}
   ```

### Phase 2: 게임 코어 구축

**실행 방식:** 순차 (첫 번째 에이전트)

| 에이전트 | 입력 | 출력 | model | run_in_background |
|---------|------|------|-------|-------------------|
| game-core-dev | 게임 컨셉 + game-engine 스킬 | src/ 코어 코드 전체 | opus | false |

**프롬프트 요약:**
```
Neon Bunker 1989 — 탑다운 웨이브 아레나 슈터 게임의 코어 엔진을 구축하라.

반드시 .claude/skills/game-engine/skill.md를 Read하고 지시를 따르라.
.claude/agents/game-core-dev.md에 정의된 역할과 산출물 구조를 따르라.

구현할 것:
1. Vite + HTML5 Canvas 프로젝트 구조
2. 60fps 게임 루프 (requestAnimationFrame)
3. 플레이어 (8방향 이동 + 사격)
4. 적 3종 (charger, shooter, splitter)
5. AABB 충돌 감지
6. 파워업 4종 (health, speed_boost, rapid_fire, shield)
7. 절차적 픽셀 아트 스프라이트 (코드 생성, 외부 파일 없음)
8. jsfxr 기반 8-bit 사운드 효과
9. 파티클 이펙트 시스템
10. HUD (점수, 체력, 웨이브)
11. CRT 스캔라인/비네트 레트로 효과
12. 메뉴/게임오버 화면

AI 시스템 연동을 위해 이 API를 Game 클래스에 반드시 포함하라:
- spawnEnemy(type, x, y, config)
- getPlayerState() → { x, y, health, score, killCount, accuracy, survivalTime }
- getActiveEnemies() → Enemy[]
- getWaveState() → { current, enemiesRemaining, timeElapsed }

임시로 기본 웨이브 시스템을 구현하여 게임이 단독으로 플레이 가능하도록 하라.
AI 시스템은 다음 Phase에서 별도로 구축한다.
```

**완료 기준:** `npm run dev`로 브라우저에서 게임이 실행되고, 플레이어가 움직이고 사격하며 적이 등장한다.

### Phase 3: AI 시스템 통합

**실행 방식:** 순차 (두 번째 에이전트, Phase 2 완료 후)

| 에이전트 | 입력 | 출력 | model | run_in_background |
|---------|------|------|-------|-------------------|
| game-ai-dev | Phase 2의 src/ 코드 전체 | src/ai/ + 기존 코드 수정 | opus | false |

**프롬프트 요약:**
```
Neon Bunker 1989의 AI 시스템을 구축하라.

반드시 .claude/skills/game-ai-system/skill.md를 Read하고 지시를 따르라.
.claude/agents/game-ai-dev.md에 정의된 역할을 따르라.

먼저 현재 src/ 코드베이스를 읽고 구조를 파악하라. 특히:
- Game 클래스의 spawnEnemy, getPlayerState, getActiveEnemies API
- 기존 웨이브 시스템 (교체 대상)
- 엔티티 구조와 적 유형

구현할 것:
1. Encounter Director — 웨이브 구성, 스폰 패턴 4종, 보스 웨이브
2. Difficulty Agent — 플레이어 성과 기반 DDA, 0.0~1.0 난이도 스코어
3. Balance Agent — 파워업 드랍 조절, 적 스탯 미세 조정, 가드레일
4. AI Config — 모든 파라미터 중앙화 (src/config/ai-config.js)
5. 디버그 오버레이 — D키 토글, AI 상태 시각화
6. 기존 게임 코드에 AI 연동 (game.js update 루프 수정)
7. 임시 웨이브 시스템을 AI 기반으로 교체

기존 코드의 API 계약을 깨뜨리지 마라.
```

**완료 기준:** 웨이브가 점진적으로 어려워지고, 디버그 모드에서 AI 상태가 보인다.

### Phase 4: QA 검증 및 버그 수정

**실행 방식:** 순차 (세 번째 에이전트, Phase 3 완료 후)

| 에이전트 | 입력 | 출력 | model | run_in_background |
|---------|------|------|-------|-------------------|
| game-qa | Phase 2+3의 src/ 코드 전체 | 수정된 코드 + QA 보고서 | opus | false |

**프롬프트 요약:**
```
Neon Bunker 1989의 전체 코드를 검증하고 버그를 수정하라.

.claude/agents/game-qa.md에 정의된 체크리스트를 따르라.

검증 순서:
1. npm install && npm run dev가 정상 동작하는지 확인
2. 코드 정적 분석 — import 누락, 미참조 변수, 타입 오류
3. 경계면 교차 비교 — AI 시스템이 호출하는 API와 실제 구현 시그니처 일치 여부
4. 게임 로직 검증 — 충돌, 스코어링, 웨이브 전환
5. AI 파라미터 검증 — 난이도 범위, 가드레일 동작
6. 발견된 버그를 직접 수정

수정 후 _workspace/qa_report.md에 QA 보고서를 작성하라:
- 발견된 이슈 목록 (심각도별)
- 수정 내역
- 미해결 이슈 (있다면)
- 최종 빌드 상태
```

**완료 기준:** `npm run dev`로 게임이 정상 실행, 콘솔 에러 없음, QA 보고서 생성.

### Phase 5: 정리

1. `_workspace/` 디렉토리 보존 (QA 보고서 등 사후 참조용)
2. 사용자에게 결과 요약 보고:
   - 구현된 기능 목록
   - AI 시스템 요약 (3대 에이전트 동작 방식)
   - 실행 방법 (`npm run dev`)
   - 알려진 제한사항
3. 게임 플레이 방법 안내

## 데이터 흐름

```
[Phase 1: 준비] → Vite 프로젝트 초기화
       ↓
[Phase 2: game-core-dev] → src/ 코어 코드 (엔진+엔티티+에셋)
       ↓ (src/ 코드를 읽고 위에 구축)
[Phase 3: game-ai-dev] → src/ai/ + 기존 코드 수정
       ↓ (전체 src/ 코드를 검증)
[Phase 4: game-qa] → 버그 수정 + QA 보고서
       ↓
[Phase 5: 정리] → 사용자에게 결과 보고
```

## 에러 핸들링

| 상황 | 전략 |
|------|------|
| game-core-dev 실패 | 1회 재시도. 재실패 시 사용자에게 에러 보고, 파이프라인 중단 |
| game-ai-dev 실패 | 1회 재시도. 재실패 시 기본 웨이브 시스템(Phase 2)으로 게임 제공 |
| game-qa 실패 | 1회 재시도. 재실패 시 Phase 3 코드 그대로 제공 + 알려진 이슈 목록 |
| 빌드 에러 | QA 에이전트에게 빌드 수정 위임 |
| API 인터페이스 불일치 | QA 에이전트가 양쪽 코드를 읽고 인터페이스 맞춤 |

## 테스트 시나리오

### 정상 흐름
1. Phase 1에서 Vite 프로젝트 초기화 완료
2. Phase 2에서 game-core-dev가 코어 게임 구현 (플레이어+적+충돌+사운드+UI)
3. Phase 3에서 game-ai-dev가 AI 3종 구현 + 기존 코드에 연동
4. Phase 4에서 game-qa가 코드 검증, 2-3개 버그 수정
5. 최종: 브라우저에서 Neon Bunker 1989 플레이 가능

### 에러 흐름
1. Phase 3에서 game-ai-dev가 game.spawnEnemy() API 시그니처를 잘못 호출
2. Phase 4에서 game-qa가 경계면 검증에서 불일치 발견
3. game-qa가 ai/ 코드의 호출 시그니처를 수정
4. QA 보고서에 "AI↔Engine 인터페이스 불일치 수정" 기록
5. 최종: 수정된 코드로 정상 실행
