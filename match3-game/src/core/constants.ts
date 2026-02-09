import type { BlockType, GameConfig } from '../types/game';

export const CONFIG: GameConfig = {
  boardSize: 8,
  blockSize: 60,
  animationSpeed: 300,
  initialLives: 5,
  targetScore: 1000,
  maxMoves: 20,
};

export const COLORS: Record<BlockType, string> = {
  red: '#FF6B6B',
  orange: '#FFA94D',
  yellow: '#FFE066',
  green: '#69DB7C',
  blue: '#4DABF7',
  purple: '#DA77F2',
};

export const SPECIAL_BLOCK_CHANCE = 0.05;

export const MATCH_MIN_LENGTH = 3;

export const SCORE_RULES = {
  base: 10,
  match3: 1,
  match4: 2,
  match5: 3,
  combo: 1.5,
};

export const ANIMATION_DURATION = {
  swap: 250,
  match: 300,
  fall: 200,
  spawn: 200,
  destroy: 150,
};

export const SPARKLE_COLORS = ['#FFD700', '#FF6B6B', '#4DABF7', '#69DB7C', '#DA77F2'];
