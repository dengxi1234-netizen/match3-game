import { Block } from './Block';
import type { Position } from '../types/game';
import { CONFIG, SPECIAL_BLOCK_CHANCE } from './constants';

export class Grid {
  private grid: (Block | null)[][];
  public readonly size: number;

  constructor(size: number = CONFIG.boardSize) {
    this.size = size;
    this.grid = this.createEmptyGrid();
  }

  private createEmptyGrid(): (Block | null)[][] {
    return Array(this.size).fill(null).map(() => Array(this.size).fill(null));
  }

  getBlock(row: number, col: number): Block | null {
    if (this.isValidPosition(row, col)) {
      return this.grid[row][col];
    }
    return null;
  }

  setBlock(row: number, col: number, block: Block | null): void {
    if (this.isValidPosition(row, col)) {
      this.grid[row][col] = block;
      if (block) {
        block.setPosition({ row, col });
      }
    }
  }

  isValidPosition(row: number, col: number): boolean {
    return row >= 0 && row < this.size && col >= 0 && col < this.size;
  }

  isAdjacent(pos1: Position, pos2: Position): boolean {
    const rowDiff = Math.abs(pos1.row - pos2.row);
    const colDiff = Math.abs(pos1.col - pos2.col);
    return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
  }

  swap(pos1: Position, pos2: Position): boolean {
    if (!this.isValidPosition(pos1.row, pos1.col) || !this.isValidPosition(pos2.row, pos2.col)) {
      return false;
    }

    const block1 = this.grid[pos1.row][pos1.col];
    const block2 = this.grid[pos2.row][pos2.col];

    this.grid[pos1.row][pos1.col] = block2;
    this.grid[pos2.row][pos2.col] = block1;

    if (block1) block1.setPosition(pos2);
    if (block2) block2.setPosition(pos1);

    return true;
  }

  findMatches(): Position[] {
    const matches: Position[] = [];
    const checked = new Set<string>();

    for (let row = 0; row < this.size; row++) {
      for (let col = 0; col < this.size; col++) {
        const block = this.getBlock(row, col);
        if (!block || block.isMatched) continue;

        const key = `${row},${col}`;
        if (checked.has(key)) continue;

        const horizontalMatch = this.findHorizontalMatch(row, col);
        const verticalMatch = this.findVerticalMatch(row, col);

        if (horizontalMatch.length >= 3) {
          matches.push(...horizontalMatch);
          horizontalMatch.forEach(p => checked.add(`${p.row},${p.col}`));
        }

        if (verticalMatch.length >= 3) {
          matches.push(...verticalMatch);
          verticalMatch.forEach(p => checked.add(`${p.row},${p.col}`));
        }
      }
    }

    return [...new Set(matches.map(p => `${p.row},${p.col}`))].map(k => {
      const [row, col] = k.split(',').map(Number);
      return { row, col };
    });
  }

  private findHorizontalMatch(startRow: number, startCol: number): Position[] {
    const block = this.getBlock(startRow, startCol);
    if (!block) return [];

    const match: Position[] = [{ row: startRow, col: startCol }];
    let col = startCol + 1;

    while (col < this.size) {
      const current = this.getBlock(startRow, col);
      if (current && current.type === block.type && !current.isMatched) {
        match.push({ row: startRow, col });
        col++;
      } else {
        break;
      }
    }

    return match.length >= 3 ? match : [];
  }

  private findVerticalMatch(startRow: number, startCol: number): Position[] {
    const block = this.getBlock(startRow, startCol);
    if (!block) return [];

    const match: Position[] = [{ row: startRow, col: startCol }];
    let row = startRow + 1;

    while (row < this.size) {
      const current = this.getBlock(row, startCol);
      if (current && current.type === block.type && !current.isMatched) {
        match.push({ row, col: startCol });
        row++;
      } else {
        break;
      }
    }

    return match.length >= 3 ? match : [];
  }

  applyGravity(): { blocks: { from: Position; to: Position }[]; newBlocks: Block[] } {
    const movements: { from: Position; to: Position }[] = [];
    const newBlocks: Block[] = [];

    for (let col = 0; col < this.size; col++) {
      let emptyRow = this.size - 1;

      for (let row = this.size - 1; row >= 0; row--) {
        const block = this.getBlock(row, col);

        if (block) {
          if (row !== emptyRow) {
            this.setBlock(emptyRow, col, block);
            this.setBlock(row, col, null);
            movements.push({ from: { row, col }, to: { row: emptyRow, col } });
          }
          emptyRow--;
        }
      }

      while (emptyRow >= 0) {
        const newBlock = Block.createRandom({ row: emptyRow, col: col }, SPECIAL_BLOCK_CHANCE);
        newBlock.setAnimationState('spawning' as any);
        this.setBlock(emptyRow, col, newBlock);
        newBlocks.push(newBlock);
        movements.push({ from: { row: -1, col }, to: { row: emptyRow, col } });
        emptyRow--;
      }
    }

    return { blocks: movements, newBlocks };
  }

  removeBlock(row: number, col: number): Block | null {
    const block = this.getBlock(row, col);
    this.setBlock(row, col, null);
    return block;
  }

  hasPossibleMoves(): boolean {
    for (let row = 0; row < this.size; row++) {
      for (let col = 0; col < this.size; col++) {
        const block = this.getBlock(row, col);
        if (!block) continue;

        if (col < this.size - 1) {
          const right = this.getBlock(row, col + 1);
          if (right) {
            this.swap({ row, col }, { row, col: col + 1 });
            if (this.findMatches().length > 0) {
              this.swap({ row, col }, { row, col: col + 1 });
              return true;
            }
            this.swap({ row, col }, { row, col: col + 1 });
          }
        }

        if (row < this.size - 1) {
          const below = this.getBlock(row + 1, col);
          if (below) {
            this.swap({ row, col }, { row: row + 1, col });
            if (this.findMatches().length > 0) {
              this.swap({ row, col }, { row: row + 1, col });
              return true;
            }
            this.swap({ row, col }, { row: row + 1, col });
          }
        }
      }
    }
    return false;
  }

  shuffle(): void {
    const blocks: Block[] = [];

    for (let row = 0; row < this.size; row++) {
      for (let col = 0; col < this.size; col++) {
        const block = this.getBlock(row, col);
        if (block) {
          blocks.push(block);
        }
      }
    }

    for (let i = blocks.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
    }

    let index = 0;
    for (let row = 0; row < this.size; row++) {
      for (let col = 0; col < this.size; col++) {
        const block = blocks[index++];
        block.setPosition({ row, col });
        this.setBlock(row, col, block);
      }
    }
  }

  clear(): void {
    this.grid = this.createEmptyGrid();
  }

  copy(): Grid {
    const newGrid = new Grid(this.size);
    for (let row = 0; row < this.size; row++) {
      for (let col = 0; col < this.size; col++) {
        const block = this.getBlock(row, col);
        if (block) {
          newGrid.setBlock(row, col, block.copy());
        }
      }
    }
    return newGrid;
  }

  forEach(callback: (block: Block | null, row: number, col: number) => void): void {
    for (let row = 0; row < this.size; row++) {
      for (let col = 0; col < this.size; col++) {
        callback(this.grid[row][col], row, col);
      }
    }
  }
}
