import { GameEngine } from './core/GameEngine';
import { Renderer } from './core/Renderer';
import type { GameState } from './types/game';
import { CONFIG } from './core/constants';

class Game {
  private engine: GameEngine;
  private renderer: Renderer;
  private animationFrameId: number | null = null;
  private isRunning: boolean = false;

  private scoreElement: HTMLElement;
  private targetElement: HTMLElement;
  private movesElement: HTMLElement;
  private progressElement: HTMLElement;
  private overlayElement: HTMLElement;
  private overlayTitle: HTMLElement;
  private overlayMessage: HTMLElement;
  private overlayButton: HTMLElement;

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

    this.engine = new GameEngine();
    this.renderer = new Renderer(canvas, this.engine);

    this.scoreElement = document.getElementById('score')!;
    this.targetElement = document.getElementById('target')!;
    this.movesElement = document.getElementById('moves')!;
    this.progressElement = document.getElementById('progress')!;
    this.overlayElement = document.getElementById('game-overlay')!;
    this.overlayTitle = document.getElementById('overlay-title')!;
    this.overlayMessage = document.getElementById('overlay-message')!;
    this.overlayButton = document.getElementById('overlay-btn')!;

    this.setupEventListeners();
    this.setupEngineCallbacks();

    this.targetElement.textContent = CONFIG.targetScore.toString();
    this.start();
  }

  private setupEventListeners(): void {
    document.getElementById('restart-btn')?.addEventListener('click', () => this.restart());
    document.getElementById('hint-btn')?.addEventListener('click', () => this.showHint());
    this.overlayButton.addEventListener('click', () => this.restart());
  }

  private setupEngineCallbacks(): void {
    this.engine.setOnStateChange((state: GameState) => this.handleStateChange(state));
    this.engine.setOnScoreChange((score: number, delta: number, combo: number) => {
      this.updateScore(score, delta, combo);
    });
    this.engine.setOnMoveChange((moves: number) => {
      this.movesElement.textContent = moves.toString();
    });
    this.engine.setOnSelectionChange(() => {
      // 可以在这里添加选中音效或其他反馈
    });
  }

  private handleStateChange(state: GameState): void {
    switch (state) {
      case 'victory':
        this.showOverlay('恭喜过关！', `你的最终分数是：${this.engine.getScoreManager().getScore()}`);
        break;
      case 'game_over':
        this.showOverlay('游戏结束', `你的最终分数是：${this.engine.getScoreManager().getScore()}`);
        break;
      case 'idle':
        this.hideOverlay();
        break;
    }
  }

  private updateScore(score: number, _delta: number, combo: number): void {
    this.scoreElement.textContent = score.toString();

    const progress = (score / CONFIG.targetScore) * 100;
    this.progressElement.style.width = `${Math.min(100, progress)}%`;

    if (combo > 1) {
      this.showComboFeedback(combo);
    }
  }

  private showComboFeedback(combo: number): void {
    const comboElement = document.createElement('div');
    comboElement.className = 'combo-feedback';
    comboElement.textContent = `${combo}x 连击！`;
    comboElement.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      font-size: 2rem;
      font-weight: bold;
      color: #ffd700;
      text-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
      pointer-events: none;
      animation: comboFade 1s ease-out forwards;
      z-index: 1000;
    `;

    document.body.appendChild(comboElement);

    setTimeout(() => {
      comboElement.remove();
    }, 1000);
  }

  private showOverlay(title: string, message: string): void {
    this.overlayTitle.textContent = title;
    this.overlayMessage.textContent = message;
    this.overlayElement.classList.add('active');
  }

  private hideOverlay(): void {
    this.overlayElement.classList.remove('active');
  }

  private showHint(): void {
    // 实现提示功能
    const grid = this.engine.getGrid();
    if (grid.hasPossibleMoves()) {
      // 高亮一个可行的移动
      console.log('存在可行移动');
    }
  }

  private restart(): void {
    this.hideOverlay();
    this.movesElement.textContent = CONFIG.maxMoves.toString();
    this.scoreElement.textContent = '0';
    this.progressElement.style.width = '0%';
    this.engine.initialize();
  }

  private start(): void {
    this.engine.initialize();
    this.isRunning = true;
    this.gameLoop();
  }

  private gameLoop(): void {
    if (!this.isRunning) return;

    const currentTime = performance.now();
    this.engine.update(currentTime);
    this.renderer.render();

    this.animationFrameId = requestAnimationFrame(() => this.gameLoop());
  }

  public stop(): void {
    this.isRunning = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }
}

// 添加动画样式
const style = document.createElement('style');
style.textContent = `
  @keyframes comboFade {
    0% {
      opacity: 1;
      transform: translate(-50%, -50%) scale(0.5);
    }
    50% {
      opacity: 1;
      transform: translate(-50%, -50%) scale(1.2);
    }
    100% {
      opacity: 0;
      transform: translate(-50%, -50%) scale(1) translateY(-50px);
    }
  }
`;
document.head.appendChild(style);

// 启动游戏
const game = new Game();

// 页面卸载时停止游戏
window.addEventListener('beforeunload', () => {
  game.stop();
});
