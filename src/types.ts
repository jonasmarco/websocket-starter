export interface DrawEvent {
  type: 'draw';
  x: number;
  y: number;
  color: string;
  lineWidth: number;
}

export interface ClearEvent {
  type: 'clear';
}

export type MessageEvent = DrawEvent | ClearEvent;

export interface PongMoveEvent {
  type: 'move';
  direction: 'up' | 'down';
  isPlayer1: boolean;
}

export interface PongGameState {
  type: 'gameState';
  state: {
    ball: { x: number; y: number; dx: number; dy: number };
    leftPaddle: number;
    rightPaddle: number;
    leftScore: number;
    rightScore: number;
    gameOver: boolean;
    winner: string | null;
  };
}

export interface PongInitEvent {
  type: 'init';
  isPlayer1: boolean;
}
