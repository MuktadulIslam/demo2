export interface Position {
  x: number;
  y: number;
}

export interface Ghost {
  id: number;
  position: Position;
  color: string;
  name: string;
  frightened: boolean;
}

export enum CellType {
  EMPTY = 0,
  WALL = 1,
  PELLET = 2,
  POWER_PELLET = 3,
}

export enum Direction {
  UP = 'UP',
  DOWN = 'DOWN',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
  NONE = 'NONE',
}

export interface GameState {
  score: number;
  lives: number;
  level: number;
  gameOver: boolean;
  won: boolean;
  paused: boolean;
}
