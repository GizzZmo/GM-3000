import { Move } from 'chess.js';

export type GameMode = 'ai' | 'pvp';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type PlayerColor = 'w' | 'b';

export interface GameState {
  fen: string;
  turn: PlayerColor;
  isGameOver: boolean;
  inCheck: boolean;
  winner: PlayerColor | 'draw' | null;
  history: string[];
  lastMove: { from: string; to: string } | null;
}

export interface TimeState {
  w: number;
  b: number;
}

export interface LogEntry {
  id: number;
  time: string;
  message: string;
}

export interface AIConfig {
    depth: number;
    randomness: number;
}

export interface MoveCandidate {
    move: Move;
    value: number;
}