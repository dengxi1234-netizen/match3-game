import { Block } from './Block';
import type { Position, AnimationState } from '../types/game';
import { ANIMATION_DURATION } from './constants';

type AnimationCallback = () => void;

interface Animation {
  id: number;
  type: AnimationType;
  startTime: number;
  duration: number;
  callback?: AnimationCallback;
  progress: number;
  isComplete: boolean;
}

const AnimationType = {
  SWAP: 'swap',
  MATCH: 'match',
  FALL: 'fall',
  SPAWN: 'spawn',
  DESTROY: 'destroy',
  SELECT: 'select',
  DESELECT: 'deselect',
} as const;

type AnimationType = typeof AnimationType[keyof typeof AnimationType];

export class AnimationController {
  private animations: Map<number, Animation>;
  private nextId: number;

  constructor() {
    this.animations = new Map();
    this.nextId = 0;
  }

  createSwapAnimation(
    block1: Block,
    block2: Block,
    onComplete?: AnimationCallback
  ): number {
    const id = this.nextId++;
    const animation: Animation = {
      id,
      type: AnimationType.SWAP,
      startTime: performance.now(),
      duration: ANIMATION_DURATION.swap,
      callback: onComplete,
      progress: 0,
      isComplete: false,
    };

    block1.setAnimationState('swapping' as AnimationState);
    block2.setAnimationState('swapping' as AnimationState);
    this.animations.set(id, animation);

    return id;
  }

  createMatchAnimation(
    blocks: Block[],
    onComplete?: AnimationCallback
  ): number {
    const id = this.nextId++;
    const animation: Animation = {
      id,
      type: AnimationType.MATCH,
      startTime: performance.now(),
      duration: ANIMATION_DURATION.match,
      callback: onComplete,
      progress: 0,
      isComplete: false,
    };

    blocks.forEach(block => block.setAnimationState('matching' as AnimationState));
    this.animations.set(id, animation);

    return id;
  }

  createFallAnimation(
    blocks: { block: Block; from: Position }[],
    onComplete?: AnimationCallback
  ): number {
    const id = this.nextId++;
    const animation: Animation = {
      id,
      type: AnimationType.FALL,
      startTime: performance.now(),
      duration: ANIMATION_DURATION.fall,
      callback: onComplete,
      progress: 0,
      isComplete: false,
    };

    blocks.forEach(({ block }) => block.setAnimationState('falling' as AnimationState));
    this.animations.set(id, animation);

    return id;
  }

  createSpawnAnimation(
    blocks: Block[],
    onComplete?: AnimationCallback
  ): number {
    const id = this.nextId++;
    const animation: Animation = {
      id,
      type: AnimationType.SPAWN,
      startTime: performance.now(),
      duration: ANIMATION_DURATION.spawn,
      callback: onComplete,
      progress: 0,
      isComplete: false,
    };

    blocks.forEach(block => block.setAnimationState('spawning' as AnimationState));
    this.animations.set(id, animation);

    return id;
  }

  createDestroyAnimation(
    blocks: Block[],
    onComplete?: AnimationCallback
  ): number {
    const id = this.nextId++;
    const animation: Animation = {
      id,
      type: AnimationType.DESTROY,
      startTime: performance.now(),
      duration: ANIMATION_DURATION.destroy,
      callback: onComplete,
      progress: 0,
      isComplete: false,
    };

    blocks.forEach(block => block.setAnimationState('destroying' as AnimationState));
    this.animations.set(id, animation);

    return id;
  }

  update(currentTime: number): Animation[] {
    const completed: Animation[] = [];

    this.animations.forEach((animation) => {
      if (animation.isComplete) return;

      const elapsed = currentTime - animation.startTime;
      animation.progress = Math.min(1, elapsed / animation.duration);

      if (animation.progress >= 1) {
        animation.isComplete = true;
        completed.push(animation);

        if (animation.callback) {
          animation.callback();
        }
      }
    });

    this.cleanup();

    return completed;
  }

  private cleanup(): void {
    this.animations.forEach((animation, id) => {
      if (animation.isComplete) {
        this.animations.delete(id);
      }
    });
  }

  isAnimating(): boolean {
    return this.animations.size > 0;
  }

  getAnimationProgress(id: number): number {
    const animation = this.animations.get(id);
    return animation ? animation.progress : 0;
  }

  cancelAnimation(id: number): void {
    this.animations.delete(id);
  }

  cancelAll(): void {
    this.animations.clear();
  }

  getEasing(progress: number, type: 'linear' | 'easeOut' | 'easeIn' | 'elastic' = 'easeOut'): number {
    switch (type) {
      case 'linear':
        return progress;
      case 'easeOut':
        return 1 - Math.pow(1 - progress, 3);
      case 'easeIn':
        return Math.pow(progress, 3);
      case 'elastic':
        const c4 = (2 * Math.PI) / 3;
        return progress === 0 ? 0 : progress === 1 ? 1 :
          Math.pow(2, -10 * progress) * Math.sin((progress * 10 - 0.75) * c4) + 1;
      default:
        return progress;
    }
  }
}
