export interface Position {
  row: number;
  col: number;
}

export interface BlockData {
  id: number;
  type: string;
  position: Position;
  isSelected: boolean;
  isMatched: boolean;
  isSpecial: boolean;
  specialType?: string;
  animationState: string;
  animationProgress: number;
}

export type BlockType = 
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'purple';

export type SpecialBlockType = 
  | 'bomb'
  | 'rainbow'
  | 'rocket_h'
  | 'rocket_v';

export type AnimationState = 
  | 'idle'
  | 'selected'
  | 'swapping'
  | 'matching'
  | 'falling'
  | 'spawning'
  | 'destroying';

export type GameState = 
  | 'initializing'
  | 'idle'
  | 'animating'
  | 'checking'
  | 'game_over'
  | 'victory';

export interface MatchResult {
  matches: Position[];
  horizontal: boolean;
  length: number;
}

export interface GameConfig {
  boardSize: number;
  blockSize: number;
  animationSpeed: number;
  initialLives: number;
  targetScore: number;
  maxMoves: number;
}

export interface GameStatus {
  score: number;
  moves: number;
  lives: number;
  level: number;
  isPlaying: boolean;
  state: GameState;
}

export interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}
