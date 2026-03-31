---
name: game-ai-system
description: "웨이브 슈팅 게임의 AI 시스템 구현 스킬. Encounter Director(웨이브 구성/적 스폰), Difficulty Agent(동적 난이도 조절 DDA), Balance Agent(밸런싱 가드레일)를 구축한다. 게임 AI, 난이도 조절, 웨이브 관리, 적 스폰 패턴을 구현할 때 이 스킬을 사용할 것."
---

# Game AI System — 웨이브 슈터 AI 에이전트

Neon Bunker 1989의 3대 AI 에이전트를 구현하는 스킬.

## AI 아키텍처 개요

```
[Wave Manager] ← 웨이브 라이프사이클 관리
     ↓
[Encounter Director] ← 웨이브별 적 구성 결정
     ↓
[Difficulty Agent] ← 플레이어 성과 기반 난이도 조절
     ↓
[Balance Agent] ← 파워업/적 스탯 미세 조정
```

AI 에이전트들은 매 프레임이 아니라 **이벤트 기반 + 주기적 tick**으로 동작한다. 매 프레임 호출은 성능을 낭비한다.

## 1. Encounter Director

웨이브 구성을 결정하고 적을 스폰한다.

### 웨이브 구성 공식

```javascript
class EncounterDirector {
  generateWave(waveNumber, difficulty) {
    const budget = this.calculateBudget(waveNumber, difficulty);
    const composition = this.selectComposition(budget, waveNumber);
    const pattern = this.selectSpawnPattern(waveNumber);
    return { composition, pattern, delay: this.calculateDelay(waveNumber) };
  }

  // 웨이브 예산: 웨이브가 올라갈수록 예산 증가, 난이도가 조절
  calculateBudget(wave, difficulty) {
    const base = 5 + wave * 2;
    return Math.floor(base * (0.7 + difficulty * 0.6));
    // difficulty 0.5 기준: wave 1 = 7, wave 5 = 15, wave 10 = 25
  }
}
```

### 적 비용 테이블

| 유형 | 비용 | 등장 조건 |
|------|------|----------|
| charger | 1 | 항상 |
| shooter | 2 | wave >= 3 |
| splitter | 3 | wave >= 5 |

### 스폰 패턴 (4종)

| 패턴 | 설명 | 구현 |
|------|------|------|
| random | 화면 가장자리 랜덤 | 상하좌우 랜덤 선택 후 해당 변 위 랜덤 좌표 |
| circle | 중앙에서 원형 배치 | 각도 균등 분배, 화면 가장자리에서 스폰 |
| v_formation | V자 대형으로 진입 | 상단에서 V 형태로 일정 간격 스폰 |
| edge_rush | 한쪽 방향에서 몰려옴 | 랜덤 변 선택, 해당 변에서 밀집 스폰 |

### 보스 웨이브

매 5웨이브마다 보스 등장. 보스는 일반 적 대신 단독 등장한다:
- 체력: wave * 5
- 크기: 일반 적의 3배
- 공격: 원형 탄막 + 돌진 패턴 교대
- 사망 시 대량 파티클 + 보너스 점수

## 2. Difficulty Agent (DDA)

플레이어 성과를 측정하고 난이도를 동적으로 조절한다.

### 메트릭 수집

```javascript
class DifficultyAgent {
  constructor() {
    this.metrics = {
      accuracy: 0,       // 명중률 (0~1)
      dodgeRate: 0,      // 회피율 (0~1)
      killSpeed: 0,      // 킬 속도 (kills/second)
      survivalTime: 0,   // 웨이브 내 생존 시간
      damageTaken: 0,    // 웨이브 내 피격 횟수
    };
    this.difficulty = 0.5;  // 0.0 (최소) ~ 1.0 (최대)
    this.tickInterval = 2000; // 2초마다 판단
  }
}
```

### 난이도 조절 공식

```javascript
tick() {
  const performance = this.calculatePerformanceScore();
  // performance > 0.6: 플레이어가 잘함 → 난이도 올림
  // performance < 0.4: 플레이어가 힘들어함 → 난이도 내림
  const delta = (performance - 0.5) * 0.1; // 최대 ±5% 변화
  this.difficulty = clamp(this.difficulty + delta, 0.1, 0.95);
}

calculatePerformanceScore() {
  return (
    this.metrics.accuracy * 0.3 +
    this.metrics.dodgeRate * 0.3 +
    normalize(this.metrics.killSpeed, 0, 2) * 0.2 +
    (1 - normalize(this.metrics.damageTaken, 0, 3)) * 0.2
  );
}
```

핵심: 변화율을 5-10%로 제한한다. 급격한 변화는 체감 난이도를 불안정하게 만든다.

### 난이도가 영향을 미치는 파라미터

| 파라미터 | difficulty 0.1 | difficulty 0.5 | difficulty 0.95 |
|---------|---------------|---------------|----------------|
| 적 속도 배율 | 0.7x | 1.0x | 1.4x |
| 적 체력 배율 | 0.8x | 1.0x | 1.3x |
| 스폰 간격 | 2.5s | 1.5s | 0.8s |
| 적 사격 간격 | 3.0s | 2.0s | 1.2s |

## 3. Balance Agent

게임 전체 밸런스를 유지하는 가드레일 역할.

### 파워업 드랍 조절

```javascript
class BalanceAgent {
  getDropChance(playerHealth, maxHealth, difficulty) {
    const healthRatio = playerHealth / maxHealth;
    let baseChance = 0.15; // 기본 15%

    // 체력 낮으면 드랍률 증가 (구제)
    if (healthRatio <= 0.4) baseChance += 0.15;
    else if (healthRatio <= 0.6) baseChance += 0.05;

    // 난이도 높으면 드랍률 약간 증가 (보상)
    baseChance += difficulty * 0.05;

    return clamp(baseChance, 0.05, 0.40);
  }
}
```

### 가드레일 규칙

| 규칙 | 조건 | 조치 |
|------|------|------|
| 최소 생존 | 1웨이브 클리어 전 사망 3회 연속 | 난이도 강제 0.2로 낮춤 |
| 최대 난이도 | difficulty > 0.95 | 0.95에서 캡 |
| 파워업 보장 | 최근 3웨이브 파워업 0개 | 다음 적 사망 시 강제 드랍 |
| 적 수 상한 | 화면 내 적 > 20 | 추가 스폰 중단 |

## AI Config 파일

모든 AI 파라미터는 `src/config/ai-config.js`에 중앙화한다:

```javascript
export const AI_CONFIG = {
  encounter: {
    baseBudget: 5,
    budgetPerWave: 2,
    bossInterval: 5,
    spawnDelay: { min: 0.3, max: 1.0 },
    restBetweenWaves: 3.0,
  },
  difficulty: {
    initial: 0.5,
    min: 0.1,
    max: 0.95,
    changeRate: 0.1,
    tickInterval: 2000,
    weights: { accuracy: 0.3, dodge: 0.3, killSpeed: 0.2, damage: 0.2 },
  },
  balance: {
    baseDropChance: 0.15,
    maxDropChance: 0.40,
    minDropChance: 0.05,
    maxEnemiesOnScreen: 20,
    guaranteedDropAfterWaves: 3,
  },
};
```

## 디버그 오버레이

디버그 모드(`D` 키 토글)에서 AI 상태를 화면에 표시한다:

- 현재 difficulty 값 (게이지 바)
- 플레이어 performance 점수
- 웨이브 예산 및 남은 적
- 파워업 드랍 확률
- 가드레일 발동 로그 (최근 3건)

## 기존 코드 연동

game-core-dev가 생성한 코드에 AI를 연동하는 포인트:

1. `game.js`의 `update(dt)`에 AI tick 호출 추가
2. 웨이브 전환 시 `encounterDirector.generateWave()` 호출
3. 적 사망/스폰 이벤트에 `difficultyAgent`와 `balanceAgent` 알림
4. `game.spawnEnemy()` API를 통해 적 생성

## 참고
- AI 파라미터 튜닝 가이드: [references/ai-tuning.md](references/ai-tuning.md)
