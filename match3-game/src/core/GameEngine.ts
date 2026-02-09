import { Grid } from './Grid';
import { Block } from './Block';
import { ScoreManager } from './ScoreManager';
import { AnimationController } from './AnimationController';
import type { Position, GameState, GameStatus, Particle } from '../types/game';
import { CONFIG, SPARKLE_COLORS } from './constants';

export class GameEngine {
  private grid: Grid;
  private scoreManager: ScoreManager;
  private animationController: AnimationController;
  private state: GameState;
  private selectedBlock: Block | null;
  private particles: Particle[];
  private particleIdCounter: number;
  private onStateChange?: (state: GameState) => void;
  private onScoreChange?: (score: number, delta: number, combo: number) => void;
  private onMoveChange?: (moves: number) => void;
  private onSelectionChange?: (block: Block | null) => void;

  constructor() {
    this.grid = new Grid(CONFIG.boardSize);
    this.scoreManager = new ScoreManager(CONFIG.targetScore, CONFIG.maxMoves);
    this.animationController = new AnimationController();
    this.state = 'initializing';
    this.selectedBlock = null;
    this.particles = [];
    this.particleIdCounter = 0;
  }

  initialize(): void {
    this.state = 'initializing';
    this.grid.clear();
    this.scoreManager.reset();
    this.selectedBlock = null;
    this.particles = [];
    this.animationController.cancelAll();

    this.fillInitialBoard();
    this.state = 'idle';
    this.notifyStateChange();
  }

  private fillInitialBoard(): void {
    const blocks: Block[] = [];

    for (let row = 0; row < this.grid.size; row++) {
      for (let col = 0; col < this.grid.size; col++) {
        let block: Block;
        let attempts = 0;
        const maxAttempts = 100;

        do {
          block = Block.createRandom({ row, col });
          attempts++;
        } while (
          attempts < maxAttempts &&
          (this.wouldCreateMatch(row, col, block.type) || this.hasNeighborMatch(row, col, block.type))
        );

        blocks.push(block);
      }
    }

    let index = 0;
    for (let row = 0; row < this.grid.size; row++) {
      for (let col = 0; col < this.grid.size; col++) {
        this.grid.setBlock(row, col, blocks[index++]);
      }
    }
  }

  private wouldCreateMatch(row: number, col: number, type: string): boolean {
    let horizontal = 1;
    let vertical = 1;

    for (let i = col - 1; i >= 0 && this.grid.getBlock(row, i)?.type === type; i--) horizontal++;
    for (let i = col + 1; i < this.grid.size && this.grid.getBlock(row, i)?.type === type; i++) horizontal++;

    for (let i = row - 1; i >= 0 && this.grid.getBlock(i, col)?.type === type; i--) vertical++;
    for (let i = row + 1; i < this.grid.size && this.grid.getBlock(i, col)?.type === type; i++) vertical++;

    return horizontal >= 3 || vertical >= 3;
  }

  private hasNeighborMatch(row: number, col: number, type: string): boolean {
    const neighbors = [
      { r: row - 1, c: col },
      { r: row + 1, c: col },
      { r: row, c: col - 1 },
      { r: row, c: col + 1 },
    ];

    for (const n of neighbors) {
      if (this.grid.isValidPosition(n.r, n.c)) {
        const block = this.grid.getBlock(n.r, n.c);
        if (block && block.type === type) {
          if (this.wouldCreateMatch(n.r, n.c, type)) {
            return true;
          }
        }
      }
    }

    return false;
  }

  handleBlockClick(row: number, col: number): void {
    if (this.state !== 'idle') return;

    const block = this.grid.getBlock(row, col);
    if (!block) return;

    if (this.selectedBlock === null) {
      this.selectBlock(block);
    } else if (this.selectedBlock === block) {
      this.deselectBlock();
    } else if (this.grid.isAdjacent(this.selectedBlock.position, { row, col })) {
      this.attemptSwap(this.selectedBlock, block);
    } else {
      this.deselectBlock();
      this.selectBlock(block);
    }
  }

  private selectBlock(block: Block): void {
    this.selectedBlock = block;
    block.select();
    this.onSelectionChange?.(block);
  }

  private deselectBlock(): void {
    if (this.selectedBlock) {
      this.selectedBlock.deselect();
      this.onSelectionChange?.(null);
    }
    this.selectedBlock = null;
  }

  private attemptSwap(block1: Block, block2: Block): void {
    this.state = 'animating';
    this.deselectBlock();

    const pos1 = block1.position;
    const pos2 = block2.position;

    this.animationController.createSwapAnimation(block1, block2, () => {
      this.grid.swap(pos1, pos2);

      const matches = this.grid.findMatches();

      if (matches.length > 0) {
        this.scoreManager.useMove();
        this.onMoveChange?.(this.scoreManager.getMoves());
        this.processMatches(matches);
      } else {
        this.grid.swap(pos1, pos2);
        this.animationController.createSwapAnimation(block1, block2, () => {
          this.state = 'idle';
          this.notifyStateChange();
        });
      }
    });

    this.notifyStateChange();
  }

  private processMatches(matches: Position[]): void {
    this.state = 'checking';

    const blocks = matches.map(p => this.grid.getBlock(p.row, p.col)).filter((b): b is Block => b !== null);

    blocks.forEach(block => block.setMatched(true));

    const points = this.scoreManager.addScore(blocks.length);
    this.onScoreChange?.(this.scoreManager.getScore(), points, this.scoreManager.getCombo());

    this.createExplosionParticles(matches);

    this.animationController.createMatchAnimation(blocks, () => {
      matches.forEach(p => {
        const block = this.grid.getBlock(p.row, p.col);
        if (block) {
          this.grid.removeBlock(p.row, p.col);
        }
      });

      this.animationController.createDestroyAnimation(blocks, () => {
        this.applyGravityAndRefill();
      });
    });
  }

  private applyGravityAndRefill(): void {
    const { blocks, newBlocks } = this.grid.applyGravity();

    const fallAnimations = blocks
      .filter(m => m.from.row >= 0)
      .map(m => ({
        block: this.grid.getBlock(m.to.row, m.to.col)!,
        from: m.from,
      }));

    this.animationController.createFallAnimation(fallAnimations, () => {
      this.animationController.createSpawnAnimation(newBlocks, () => {
        const newMatches = this.grid.findMatches();

        if (newMatches.length > 0) {
          this.scoreManager.resetCombo();
          setTimeout(() => this.processMatches(newMatches), 100);
        } else {
          this.checkGameState();
        }
      });
    });
  }

  private checkGameState(): void {
    if (this.scoreManager.isVictory()) {
      this.state = 'victory';
      this.notifyStateChange();
    } else if (this.scoreManager.isGameOver()) {
      this.state = 'game_over';
      this.notifyStateChange();
    } else if (!this.grid.hasPossibleMoves()) {
      this.grid.shuffle();
      setTimeout(() => this.checkGameState(), 500);
    } else {
      this.state = 'idle';
      this.notifyStateChange();
    }
  }

  private createExplosionParticles(positions: Position[], color?: string): void {
    const blockSize = CONFIG.blockSize;
    const centerX = positions.reduce((sum, p) => sum + p.col * blockSize + blockSize / 2, 0) / positions.length;
    const centerY = positions.reduce((sum, p) => sum + p.row * blockSize + blockSize / 2, 0) / positions.length;

    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 4;

      this.particles.push({
        id: this.particleIdCounter++,
        x: centerX,
        y: centerY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        color: color || SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
        size: 3 + Math.random() * 4,
      });
    }
  }

  update(currentTime: number): void {
    this.animationController.update(currentTime);

    this.particles = this.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1;
      p.life -= 0.02;
      return p.life > 0;
    });
  }

  getParticles(): Particle[] {
    return this.particles;
  }

  getGrid(): Grid {
    return this.grid;
  }

  getScoreManager(): ScoreManager {
    return this.scoreManager;
  }

  getState(): GameState {
    return this.state;
  }

  getSelectedBlock(): Block | null {
    return this.selectedBlock;
  }

  getStatus(): GameStatus {
    return {
      score: this.scoreManager.getScore(),
      moves: this.scoreManager.getMoves(),
      lives: 0,
      level: 1,
      isPlaying: this.state !== 'idle' && this.state !== 'initializing',
      state: this.state,
    };
  }

  setOnStateChange(callback: (state: GameState) => void): void {
    this.onStateChange = callback;
  }

  setOnScoreChange(callback: (score: number, delta: number, combo: number) => void): void {
    this.onScoreChange = callback;
  }

  setOnMoveChange(callback: (moves: number) => void): void {
    this.onMoveChange = callback;
  }

  setOnSelectionChange(callback: (block: Block | null) => void): void {
    this.onSelectionChange = callback;
  }

  private notifyStateChange(): void {
    this.onStateChange?.(this.state);
  }
}
