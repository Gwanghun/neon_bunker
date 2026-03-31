# Neon Bunker 1989

> 1980-90년대 레트로 감성의 탑다운 웨이브 아레나 슈터 + 뱀파이어 서바이벌 스타일 성장 시스템

![HTML5](https://img.shields.io/badge/HTML5-Canvas-E34F26?logo=html5&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?logo=vite&logoColor=white)

## 개요

**Neon Bunker 1989**는 네온 색상의 사이버펑크 세계에서 끝없이 밀려오는 적들을 상대하는 서바이벌 슈터 게임입니다. 플레이어는 수동 사격으로 적을 처치하고, 경험치를 모아 레벨업하며, 자동 보조무기와 패시브 모듈을 조합하여 나만의 빌드를 완성합니다.

- 외부 이미지/사운드 파일 없이 **100% 코드로 생성**된 픽셀 아트와 8-bit 사운드
- AI 기반 **동적 난이도 조절(DDA)** 시스템
- 12분 시간 제한 런 기반 게임플레이

## 기술 스택

- **렌더링**: HTML5 Canvas 2D
- **언어**: JavaScript (ES Modules)
- **번들러**: Vite
- **사운드**: Howler.js + 인라인 jsfxr 합성
- **AI**: 자체 구현 (Encounter Director, Difficulty Agent, Balance Agent)

## 설치 방법

```bash
git clone https://github.com/Gwanghun/neon_bunker.git
cd neon_bunker
npm install
```

## 실행 방법

```bash
# 개발 서버 (핫 리로드)
npm run dev

# 프로덕션 빌드
npm run build

# 빌드 결과물 미리보기
npm run preview
```

브라우저에서 `http://localhost:5173` 접속 후 **Enter**를 눌러 게임을 시작합니다.

## 조작법

| 조작 | 키 |
|------|---|
| 이동 | `WASD` / 화살표 키 |
| 사격 | `Space` / 마우스 클릭 |
| 조준 | 마우스 방향 |
| 레벨업 선택 | `1` / `2` / `3` 또는 마우스 클릭 |
| 일시정지 | `ESC` / `P` |
| AI 디버그 | `` ` `` (백틱) |
| 재시작 | `Enter` (게임 오버 시) |

## 주요 기능

### 코어 게임플레이
- 8방향 이동 + 마우스 에이밍 수동 사격
- 적 3종: **Charger**(돌격), **Shooter**(원거리), **Splitter**(분열)
- 매 5웨이브마다 등장하는 **보스**
- AABB 충돌 감지, 파티클 이펙트

### 뱀파이어 서바이벌 스타일 성장 시스템
- **XP 보석 수집**: 적 처치 시 3등급 XP 보석 드랍 (소/중/대)
- **레벨업 선택**: 게임 일시정지 후 3개 카드 중 무기/패시브 선택
- **무기 슬롯 6개**: 메인 무기(수동) + 자동 보조무기 조합
- **패시브 슬롯 6개**: 스탯 보너스 모듈 장착
- **최대 Lv.8 업그레이드**: 무기/패시브 단계적 강화
- **12분 시간 제한 런**: 생존하면 승리, 사망 시 결과 화면

### 자동 보조무기 (3종)

| 무기 | 공격 패턴 |
|------|----------|
| **Sentry Drone** | 가장 가까운 적을 자동 추적 사격 |
| **Orbit Blades** | 플레이어 주변을 회전하는 에너지 칼날 |
| **Arc Emitter** | 적 사이를 전이하는 체인 라이트닝 |

### 패시브 모듈 (5종)

| 모듈 | 효과 |
|------|------|
| **Overclock Chip** | 무기 쿨다운 감소 (최대 -40%) |
| **Capacitor Pack** | 전체 데미지 증가 (최대 +50%) |
| **Magnet Coil** | XP 보석 흡입 범위 증가 |
| **Reactor Core** | 공격 범위 증가 (최대 +50%) |
| **Nano Armor** | 방어력 + 최대 체력 증가 |

### AI 시스템
- **Encounter Director**: 예산 기반 웨이브 구성, 스폰 패턴 4종 (Random, Circle, V-Formation, Edge Rush)
- **Difficulty Agent (DDA)**: 명중률/회피율/킬 속도를 분석하여 난이도 0.0~1.0 실시간 조절
- **Balance Agent**: 파워업 드랍 보장, 난이도 캡, 적 수 상한 등 가드레일

### 레트로 비주얼
- 네온 색상 팔레트 (시안/마젠타/핫핑크)
- CRT 스캔라인 + 비네트 효과
- 절차적 생성 픽셀 아트 스프라이트
- 인라인 jsfxr 8-bit 사운드 합성

## 디렉토리 구조

```
src/
├── main.js                    # Vite 엔트리포인트
├── style.css                  # 전역 스타일
├── engine/
│   ├── game.js                # 게임 루프, 상태 관리, 공개 API
│   ├── renderer.js            # Canvas 렌더링, CRT 효과
│   ├── input.js               # 키보드/마우스 입력
│   └── collision.js           # AABB 충돌 감지
├── entities/
│   ├── player.js              # 플레이어 (이동, 사격, 체력)
│   ├── enemy.js               # 적 3종 + 보스
│   ├── bullet.js              # 총알 (플레이어/적)
│   ├── powerup.js             # 체력 회복 아이템
│   ├── xp-gem.js              # XP 보석 (3등급)
│   └── auto-weapons.js        # 자동 보조무기 3종
├── systems/
│   ├── wave-manager.js        # 웨이브 라이프사이클
│   ├── score.js               # 점수 + 킬 스트릭
│   ├── particle.js            # 파티클 이펙트
│   ├── ui.js                  # HUD (점수, 체력, XP바, 슬롯)
│   ├── inventory.js           # 무기/패시브 인벤토리
│   ├── levelup-ui.js          # 레벨업 카드 선택 UI
│   └── debug-overlay.js       # AI 디버그 오버레이
├── ai/
│   ├── encounter-director.js  # 웨이브 구성 AI
│   ├── difficulty-agent.js    # 동적 난이도 조절
│   └── balance-agent.js       # 밸런싱 가드레일
├── assets/
│   ├── sprites.js             # 절차적 픽셀 아트 스프라이트
│   └── sounds.js              # jsfxr 8-bit 사운드 합성
└── config/
    ├── game-config.js         # 게임 상수
    ├── ai-config.js           # AI 파라미터
    ├── weapon-defs.js         # 무기 정의 테이블
    ├── passive-defs.js        # 패시브 모듈 정의
    └── evolution-defs.js      # 진화 정의 (Phase 2 예정)
```

## 스크린샷

> `npm run dev`로 실행 후 브라우저에서 직접 확인하세요.

## 향후 계획

- [ ] 무기 진화 시스템 (Lv.8 무기 + 특정 패시브 → 진화 무기)
- [ ] 보스 상자 드랍 + 진화 트리거
- [ ] 골드 수집 + 영구 업그레이드 (메타 프로그레션)
- [ ] Union 조합 (두 무기 합체)
- [ ] 캐릭터 선택 (시작 무기 차별화)
- [ ] 30분 풀 런 밸런싱

## 라이선스

MIT License
