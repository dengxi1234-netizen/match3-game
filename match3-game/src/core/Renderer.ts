import { GameEngine } from './GameEngine';
import { Block } from './Block';
import { CONFIG } from './constants';

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private engine: GameEngine;
  private blockSize: number;
  private padding: number;
  private selectedBlock: Block | null;

  constructor(canvas: HTMLCanvasElement, engine: GameEngine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.engine = engine;
    this.blockSize = CONFIG.blockSize;
    this.padding = 20;
    this.selectedBlock = null;

    this.resizeCanvas();
    this.setupEventListeners();
  }

  private resizeCanvas(): void {
    const containerSize = Math.min(window.innerWidth, window.innerHeight) - 100;
    const size = Math.min(containerSize, this.blockSize * 8 + this.padding * 2);

    this.canvas.width = size;
    this.canvas.height = size;
    this.blockSize = (size - this.padding * 2) / 8;
  }

  private setupEventListeners(): void {
    this.canvas.addEventListener('click', (e) => this.handleClick(e));
    this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));

    window.addEventListener('resize', () => this.resizeCanvas());
  }

  private handleClick(event: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const col = Math.floor((x - this.padding) / this.blockSize);
    const row = Math.floor((y - this.padding) / this.blockSize);

    if (this.engine.getGrid().isValidPosition(row, col)) {
      this.engine.handleBlockClick(row, col);
    }
  }

  private handleMouseMove(event: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const col = Math.floor((x - this.padding) / this.blockSize);
    const row = Math.floor((y - this.padding) / this.blockSize);

    const block = this.engine.getGrid().getBlock(row, col);

    if (block !== this.selectedBlock) {
      this.selectedBlock = block;
    }
  }

  render(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.drawBackground();
    this.drawGrid();
    this.drawBlocks();
    this.drawParticles();
  }

  private drawBackground(): void {
    this.ctx.fillStyle = '#2C3E50';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    this.ctx.lineWidth = 1;

    for (let i = 0; i <= 8; i++) {
      const pos = this.padding + i * this.blockSize;
      this.ctx.beginPath();
      this.ctx.moveTo(pos, this.padding);
      this.ctx.lineTo(pos, this.canvas.height - this.padding);
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(this.padding, pos);
      this.ctx.lineTo(this.canvas.width - this.padding, pos);
      this.ctx.stroke();
    }
  }

  private drawGrid(): void {
    this.engine.getGrid().forEach((block, row, col) => {
      if (block?.isSelected) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        this.ctx.fillRect(
          this.padding + col * this.blockSize,
          this.padding + row * this.blockSize,
          this.blockSize,
          this.blockSize
        );
      }
    });
  }

  private drawBlocks(): void {
    this.engine.getGrid().forEach((block, row, col) => {
      if (block) {
        this.drawBlock(block, row, col);
      }
    });
  }

  private drawBlock(block: Block, row: number, col: number): void {
    const x = this.padding + col * this.blockSize;
    const y = this.padding + row * this.blockSize;
    const size = this.blockSize - 4;
    const offset = 2;

    let progress = block.data.animationProgress;
    let alpha = 1;

    switch (block.animationState) {
      case 'matching':
        progress = Math.min(1, progress * 2);
        alpha = 1 - progress;
        break;
      case 'destroying':
        progress = Math.min(1, progress * 2);
        alpha = 1 - progress;
        break;
      case 'swapping':
        break;
    }

    this.ctx.globalAlpha = alpha;

    const baseColor = block.getColor();

    if (block.isSelected) {
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      this.ctx.fillRect(x, y, this.blockSize, this.blockSize);
    }

    this.drawRoundedRect(x + offset, y + offset, size, size, 8, baseColor);

    if (block.data.isSpecial) {
      this.drawSpecialIndicator(x, y, size, block);
    } else {
      this.drawBlockIcon(x, y, size, block.type);
    }

    this.ctx.globalAlpha = 1;

    if (block.isMatched) {
      this.ctx.strokeStyle = '#FFD700';
      this.ctx.lineWidth = 3;
      this.ctx.strokeRect(x + offset, y + offset, size, size);
    }
  }

  private drawRoundedRect(x: number, y: number, width: number, height: number, radius: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.moveTo(x + radius, y);
    this.ctx.lineTo(x + width - radius, y);
    this.ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    this.ctx.lineTo(x + width, y + height - radius);
    this.ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    this.ctx.lineTo(x + radius, y + height);
    this.ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    this.ctx.lineTo(x, y + radius);
    this.ctx.quadraticCurveTo(x, y, x + radius, y);
    this.ctx.closePath();
    this.ctx.fill();

    this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
  }

  private drawBlockIcon(x: number, y: number, size: number, type: string): void {
    const centerX = x + size / 2;
    const centerY = y + size / 2;
    const iconSize = size * 0.3;

    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    this.ctx.lineWidth = 2;

    switch (type) {
      case 'red':
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, iconSize, 0, Math.PI * 2);
        this.ctx.fill();
        break;
      case 'orange':
        this.ctx.beginPath();
        this.ctx.moveTo(centerX, centerY - iconSize);
        this.ctx.lineTo(centerX + iconSize, centerY + iconSize);
        this.ctx.lineTo(centerX - iconSize, centerY + iconSize);
        this.ctx.closePath();
        this.ctx.fill();
        break;
      case 'yellow':
        this.ctx.fillRect(centerX - iconSize, centerY - iconSize, iconSize * 2, iconSize * 2);
        break;
      case 'green':
        this.ctx.beginPath();
        this.ctx.moveTo(centerX, centerY - iconSize);
        this.ctx.lineTo(centerX + iconSize, centerY);
        this.ctx.lineTo(centerX, centerY + iconSize);
        this.ctx.lineTo(centerX - iconSize, centerY);
        this.ctx.closePath();
        this.ctx.fill();
        break;
      case 'blue':
        this.ctx.beginPath();
        this.ctx.ellipse(centerX, centerY, iconSize, iconSize * 0.6, 0, 0, Math.PI * 2);
        this.ctx.fill();
        break;
      case 'purple':
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY - iconSize * 0.3, iconSize * 0.6, Math.PI, 0);
        this.ctx.lineTo(centerX + iconSize, centerY + iconSize);
        this.ctx.lineTo(centerX - iconSize, centerY + iconSize);
        this.ctx.closePath();
        this.ctx.fill();
        break;
    }
  }

  private drawSpecialIndicator(x: number, y: number, size: number, block: Block): void {
    const centerX = x + size / 2;
    const centerY = y + size / 2;

    this.ctx.strokeStyle = '#FFD700';
    this.ctx.lineWidth = 3;
    this.ctx.setLineDash([4, 4]);

    const radius = size * 0.35;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    this.ctx.fillStyle = '#FFD700';
    this.ctx.font = `bold ${size * 0.3}px Arial`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';

    let symbol = '';
    switch (block.data.specialType) {
      case 'bomb':
        symbol = '💣';
        break;
      case 'rainbow':
        symbol = '🌈';
        break;
      case 'rocket_h':
        symbol = '→';
        break;
      case 'rocket_v':
        symbol = '↓';
        break;
    }

    if (symbol) {
      this.ctx.fillText(symbol, centerX, centerY);
    }
  }

  private drawParticles(): void {
    const particles = this.engine.getParticles();

    particles.forEach(p => {
      this.ctx.globalAlpha = p.life;
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      this.ctx.fill();
    });

    this.ctx.globalAlpha = 1;
  }
}
