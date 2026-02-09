import type { BlockData, Position, BlockType, AnimationState, SpecialBlockType } from '../types/game';
import { COLORS } from './constants';

export class Block {
  public data: BlockData;
  private static idCounter = 0;

  constructor(type: BlockType, position: Position, isSpecial: boolean = false, specialType?: SpecialBlockType) {
    this.data = {
      id: Block.idCounter++,
      type,
      position: { ...position },
      isSelected: false,
      isMatched: false,
      isSpecial,
      specialType,
      animationState: 'idle',
      animationProgress: 0,
    };
  }

  get type(): BlockType {
    return this.data.type as BlockType;
  }

  get position(): Position {
    return { ...this.data.position };
  }

  get isSelected(): boolean {
    return this.data.isSelected;
  }

  get isMatched(): boolean {
    return this.data.isMatched;
  }

  get animationState(): AnimationState {
    return this.data.animationState as AnimationState;
  }

  setAnimationState(state: AnimationState): void {
    this.data.animationState = state;
    this.data.animationProgress = 0;
  }

  updateAnimationProgress(progress: number): void {
    this.data.animationProgress = Math.min(1, Math.max(0, progress));
  }

  select(): void {
    this.data.isSelected = true;
    this.data.animationState = 'selected';
  }

  deselect(): void {
    this.data.isSelected = false;
    this.data.animationState = 'idle';
  }

  setMatched(matched: boolean): void {
    this.data.isMatched = matched;
    if (matched) {
      this.data.animationState = 'matching';
    }
  }

  setPosition(position: Position): void {
    this.data.position = { ...position };
  }

  getColor(): string {
    return COLORS[this.data.type as BlockType];
  }

  copy(): Block {
    const newBlock = new Block(
      this.data.type as BlockType,
      this.data.position,
      this.data.isSpecial,
      this.data.specialType as SpecialBlockType | undefined
    );
    newBlock.data.isSelected = this.data.isSelected;
    newBlock.data.isMatched = this.data.isMatched;
    newBlock.data.animationState = this.data.animationState;
    newBlock.data.animationProgress = this.data.animationProgress;
    return newBlock;
  }

  static createRandom(position: Position, specialChance: number = 0): Block {
    const types: BlockType[] = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];
    const type = types[Math.floor(Math.random() * types.length)];
    const isSpecial = Math.random() < specialChance;
    let specialType: SpecialBlockType | undefined;

    if (isSpecial) {
      const specialTypes: SpecialBlockType[] = ['bomb', 'rainbow', 'rocket_h', 'rocket_v'];
      specialType = specialTypes[Math.floor(Math.random() * specialTypes.length)];
    }

    return new Block(type, position, isSpecial, specialType);
  }
}
