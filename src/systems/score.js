export class ScoreSystem {
  constructor() {
    this.score = 0;
    this.highScore = this.loadHighScore();
    this.multiplier = 1;
    this.multiplierTimer = 0;
    this.killStreak = 0;
    this.killStreakTimer = 0;
    this.killStreakTimeout = 2; // seconds before streak resets
  }

  addScore(points) {
    this.score += Math.floor(points * this.multiplier);
    this.killStreak++;
    this.killStreakTimer = this.killStreakTimeout;

    // Increase multiplier based on kill streak
    if (this.killStreak >= 10) {
      this.multiplier = 3;
    } else if (this.killStreak >= 5) {
      this.multiplier = 2;
    } else {
      this.multiplier = 1;
    }
  }

  update(dt) {
    if (this.killStreakTimer > 0) {
      this.killStreakTimer -= dt;
      if (this.killStreakTimer <= 0) {
        this.killStreak = 0;
        this.multiplier = 1;
      }
    }
  }

  reset() {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.saveHighScore();
    }
    this.score = 0;
    this.multiplier = 1;
    this.killStreak = 0;
    this.killStreakTimer = 0;
  }

  loadHighScore() {
    try {
      return parseInt(localStorage.getItem('neonBunkerHighScore') || '0', 10);
    } catch {
      return 0;
    }
  }

  saveHighScore() {
    try {
      localStorage.setItem('neonBunkerHighScore', String(this.highScore));
    } catch {
      // localStorage not available
    }
  }
}
