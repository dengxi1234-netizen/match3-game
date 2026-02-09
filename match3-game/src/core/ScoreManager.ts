import type { GameStatus } from '../types/game';
import { SCORE_RULES } from './constants';

export class ScoreManager {
  private score: number;
  private moves: number;
  private combo: number;
  private readonly targetScore: number;
  private readonly maxMoves: number;

  constructor(targetScore: number = 1000, maxMoves: number = 20) {
    this.score = 0;
    this.moves = maxMoves;
    this.combo = 0;
    this.targetScore = targetScore;
    this.maxMoves = maxMoves;
  }

  getScore(): number {
    return this.score;
  }

  getMoves(): number {
    return this.moves;
  }

  getTargetScore(): number {
    return this.targetScore;
  }

  getCombo(): number {
    return this.combo;
  }

  isVictory(): boolean {
    return this.score >= this.targetScore;
  }

  isGameOver(): boolean {
    return this.moves <= 0 && !this.isVictory();
  }

  getProgress(): number {
    return Math.min(1, this.score / this.targetScore);
  }

  reset(): void {
    this.score = 0;
    this.moves = this.maxMoves;
    this.combo = 0;
  }

  useMove(): void {
    this.moves = Math.max(0, this.moves - 1);
  }

  calculateScore(matchedCount: number): number {
    let multiplier = SCORE_RULES.match3;
    if (matchedCount >= 5) {
      multiplier = SCORE_RULES.match5;
    } else if (matchedCount >= 4) {
      multiplier = SCORE_RULES.match4;
    }

    const baseScore = SCORE_RULES.base * matchedCount;
    const comboMultiplier = this.combo > 0 ? Math.pow(SCORE_RULES.combo, this.combo - 1) : 1;

    return Math.floor(baseScore * multiplier * comboMultiplier);
  }

  addScore(matchedCount: number): number {
    const points = this.calculateScore(matchedCount);
    this.score += points;
    this.combo++;
    return points;
  }

  resetCombo(): void {
    this.combo = 0;
  }

  getStatus(): Omit<GameStatus, 'state' | 'isPlaying' | 'level' | 'lives'> {
    return {
      score: this.score,
      moves: this.moves,
    };
  }

  copy(): ScoreManager {
    const manager = new ScoreManager(this.targetScore, this.maxMoves);
    manager.score = this.score;
    manager.moves = this.moves;
    manager.combo = this.combo;
    return manager;
  }
}
