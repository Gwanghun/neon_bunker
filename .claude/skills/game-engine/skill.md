---
name: game-engine
description: "HTML5 Canvas 기반 2D 레트로 게임 엔진 구축 스킬. 게임 루프, 엔티티 시스템, 충돌 감지, 픽셀 아트 렌더링, 8-bit 사운드, 파티클 이펙트를 구현한다. 게임을 만들거나, Canvas 게임 엔진을 구축하거나, 레트로 게임 개발을 요청할 때 이 스킬을 사용할 것."
---

# Game Engine — HTML5 Canvas 2D 레트로 게임 엔진

Neon Bunker 1989의 코어 게임 엔진을 구축하는 스킬.

## 프로젝트 셋업

Vite + Vanilla JS 프로젝트로 구성한다:

```bash
npm create vite@latest . -- --template vanilla
npm install howler
```

jsfxr은 CDN이 아닌 인라인 구현으로 포함한다. 외부 의존성을 최소화하기 위함이다.

## 게임 루프 구조

```javascript
// engine/game.js 핵심 구조
class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = 'menu'; // menu | playing | paused | gameover
    this.entities = { players: [], enemies: [], bullets: [], powerups: [], particles: [] };
    this.score = 0;
    this.wave = 0;
    this.lastTime = 0;
  }

  loop(timestamp) {
    const dt = (timestamp - this.lastTime) / 1000;
    this.lastTime = timestamp;
    this.update(Math.min(dt, 0.05)); // 50ms 캡으로 스파이크 방지
    this.render();
    requestAnimationFrame(t => this.loop(t));
  }

  update(dt) { /* 엔티티 업데이트 → 충돌 체크 → 클린업 */ }
  render() { /* 배경 → 엔티티 → 파티클 → UI 순서 */ }
}
```

dt는 반드시 캡을 건다. 탭 전환 후 복귀 시 큰 dt가 들어오면 게임이 폭주한다.

## 엔티티 인터페이스

모든 게임 오브젝트는 이 인터페이스를 따른다:

```javascript
{
  x, y,           // 위치
  width, height,  // 히트박스 크기
  alive: true,    // false면 다음 프레임에 제거
  update(dt) {},  // 매 프레임 호출
  render(ctx) {}  // 매 프레임 렌더링
}
```

## 적 유형 (3종)

| 유형 | 행동 | 스프라이트 색상 |
|------|------|--------------|
| charger | 플레이어 방향으로 직진 돌격 | 빨강 (#ff0040) |
| shooter | 일정 거리 유지하며 사격 | 보라 (#8000ff) |
| splitter | 사망 시 2개 소형으로 분열 | 초록 (#00ff80) |

## 적 스폰 API (AI 시스템 연결용)

AI 시스템이 이 API를 통해 적을 관리한다:

```javascript
// Game 클래스의 공개 메서드
spawnEnemy(type, x, y, config = {})
getPlayerState()   // { x, y, health, score, killCount, accuracy, survivalTime }
getActiveEnemies() // Enemy[]
getWaveState()     // { current, enemiesRemaining, timeElapsed }
```

## 픽셀 아트 스프라이트 생성

외부 이미지 없이 Canvas API로 스프라이트를 절차적 생성한다:

```javascript
// assets/sprites.js
function createSprite(pixelData, scale = 3) {
  const offscreen = new OffscreenCanvas(pixelData[0].length * scale, pixelData.length * scale);
  const ctx = offscreen.getContext('2d');
  pixelData.forEach((row, y) => row.forEach((color, x) => {
    if (color) {
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }));
  return offscreen;
}
```

스프라이트는 2D 배열로 정의한다. null은 투명, 문자열은 색상코드. 크기는 8x8 ~ 16x16 픽셀.

## 색상 팔레트 (네온 레트로)

```javascript
const PALETTE = {
  bg: '#0a0a2e',        // 짙은 남색 배경
  player: '#00ffff',    // 시안
  bullet: '#ffff00',    // 노랑
  enemy1: '#ff0040',    // 핫핑크
  enemy2: '#8000ff',    // 보라
  enemy3: '#00ff80',    // 네온 그린
  powerup: '#ff8000',   // 오렌지
  ui: '#ffffff',        // 흰색 UI
  particle: '#ff00ff',  // 마젠타
};
```

## 사운드 시스템

jsfxr 파라미터로 8-bit 효과음을 정의한다:

| 효과 | 유형 |
|------|------|
| 플레이어 사격 | 레이저/zap |
| 적 피격 | 히트/explosion |
| 적 사망 | 짧은 폭발 |
| 파워업 획득 | 상승 톤 |
| 게임 오버 | 하강 톤 |
| 웨이브 시작 | 팡파레 |

Howler.js로 AudioSprite를 관리한다. 사운드 로딩 실패 시 무음으로 진행한다.

## CRT 레트로 효과

렌더링 마지막에 CRT 스캔라인 효과를 오버레이한다:

```javascript
function applyCRTEffect(ctx, width, height) {
  // 스캔라인 (2px 간격 반투명 검정선)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
  for (let y = 0; y < height; y += 3) {
    ctx.fillRect(0, y, width, 1);
  }
  // 비네트 (화면 가장자리 어둡게)
  const gradient = ctx.createRadialGradient(width/2, height/2, height/3, width/2, height/2, height);
  gradient.addColorStop(0, 'transparent');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0.4)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}
```

## 충돌 감지

AABB (Axis-Aligned Bounding Box) 충돌을 사용한다:

```javascript
function checkCollision(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x &&
         a.y < b.y + b.height && a.y + a.height > b.y;
}
```

충돌 체크 순서: 플레이어 총알 vs 적 → 적 총알 vs 플레이어 → 플레이어 vs 파워업 → 플레이어 vs 적

## 참고
- 게임 상수 세부 값: [references/game-constants.md](references/game-constants.md)
