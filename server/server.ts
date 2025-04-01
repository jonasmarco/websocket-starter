import {
  RawData,
  WebSocket,
  WebSocketServer,
} from 'ws';

const wss = new WebSocketServer({ port: 3001 });

// Estado inicial do jogo Pong
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const PADDLE_HEIGHT = 100;
const PADDLE_WIDTH = 10;
const BALL_SIZE = 10;
const BALL_SPEED = 5;
const PADDLE_SPEED = 50;

let gameState: {
  ball: { x: number, y: number, dx: number, dy: number },
  leftPaddle: number,
  rightPaddle: number,
  leftScore: number,
  rightScore: number,
  gameOver: boolean,
  winner: string | null
} = {
  ball: { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2, dx: BALL_SPEED, dy: BALL_SPEED },
  leftPaddle: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
  rightPaddle: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
  leftScore: 0,
  rightScore: 0,
  gameOver: false,
  winner: null
};

const updateGame = () => {
  if (gameState.gameOver) return;
  let collisionOccurred = false;

  // Atualizar posição da bola
  gameState.ball.x += gameState.ball.dx;
  gameState.ball.y += gameState.ball.dy;

  // Colisão com as paredes superior e inferior
  if (gameState.ball.y <= 0 || gameState.ball.y >= CANVAS_HEIGHT - BALL_SIZE) {
    gameState.ball.dy *= -1;
    collisionOccurred = true;
  }

  // Colisão com as raquetes
  if (
    gameState.ball.x <= PADDLE_WIDTH &&
    gameState.ball.y >= gameState.leftPaddle &&
    gameState.ball.y <= gameState.leftPaddle + PADDLE_HEIGHT
  ) {
    gameState.ball.dx *= -1;
    collisionOccurred = true;
  }

  if (
    gameState.ball.x >= CANVAS_WIDTH - PADDLE_WIDTH - BALL_SIZE &&
    gameState.ball.y >= gameState.rightPaddle &&
    gameState.ball.y <= gameState.rightPaddle + PADDLE_HEIGHT
  ) {
    gameState.ball.dx *= -1;
    collisionOccurred = true;
  }

  // Pontuação
  if (gameState.ball.x <= 0) {
    gameState.rightScore++;
    resetBall();
  }
  if (gameState.ball.x >= CANVAS_WIDTH) {
    gameState.leftScore++;
    resetBall();
  }

  // Verificar fim de jogo
  if (gameState.leftScore >= 10) {
    gameState.gameOver = true;
    gameState.winner = "Jogador 1";
  } else if (gameState.rightScore >= 10) {
    gameState.gameOver = true;
    gameState.winner = "Jogador 2";
  }

  // Enviar estado atualizado para todos os clientes
  broadcast({ type: 'gameState', state: gameState });
};

const resetBall = () => {
  gameState.ball.x = CANVAS_WIDTH / 2;
  gameState.ball.y = CANVAS_HEIGHT / 2;
  gameState.ball.dx = BALL_SPEED * (Math.random() > 0.5 ? 1 : -1);
  gameState.ball.dy = BALL_SPEED * (Math.random() > 0.5 ? 1 : -1);
};

const broadcast = (message: any) => {
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(message));
    }
  });
};

setInterval(updateGame, 1000 / 60); // 60 FPS

const drawingHistory: any[] = []; // Histórico dos eventos de desenho

wss.on('connection', (ws: WebSocket) => {
  if (wss.clients.size > 2) {
    ws.send(JSON.stringify({ type: 'error', message: 'Jogo cheio!' }));
    ws.close();
    return;
  }
  let isPlayer1 = wss.clients.size === 1;
  (ws as any).isPlayer1 = isPlayer1;
  ws.send(JSON.stringify({ type: 'init', isPlayer1 }));

  // Envie o histórico de desenho para o novo cliente
  ws.send(JSON.stringify({ type: 'history', history: drawingHistory }));

  if (wss.clients.size === 2) {
    // Resetar estado do jogo
    gameState = {
      ball: { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2, dx: BALL_SPEED, dy: BALL_SPEED },
      leftPaddle: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
      rightPaddle: CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2,
      leftScore: 0,
      rightScore: 0,
      gameOver: false,
      winner: null
    };
    broadcast({ type: 'gameState', state: gameState });
  }

  ws.on('message', (message: RawData) => {
    try {
      const data = JSON.parse(message.toString());

      if (data.type === 'move') {
        const paddle = data.isPlayer1 ? 'leftPaddle' : 'rightPaddle';
        const newPos = gameState[paddle] + (data.direction === 'up' ? -PADDLE_SPEED : PADDLE_SPEED);

        if (newPos >= 0 && newPos <= CANVAS_HEIGHT - PADDLE_HEIGHT) {
          gameState[paddle] = newPos;
          // Enviar atualização imediata do estado
          broadcast({ type: 'gameState', state: gameState });
        }
      } else if (data.type === 'draw') {
        drawingHistory.push(data); // Salvar evento no histórico
        broadcast({ type: 'draw', ...data });
      } else if (data.type === 'clear') {
        drawingHistory.length = 0; // Limpar histórico
        broadcast(data);
      } else if (data.type === 'draw' || data.type === 'clear') {
        broadcast(data);
      }
    } catch (error) {
      console.error('Erro ao processar mensagem:', error);
    }
  });

  ws.on('close', () => {
    if (wss.clients.size < 2) {
      gameState.gameOver = true;
      gameState.winner = "Jogador desconectado";
      broadcast({ type: 'gameState', state: gameState });
    }
  });
});

wss.on('listening', () => {
  console.log('\x1b[32m%s\x1b[0m', '🚀 Servidor WebSocket rodando em ws://localhost:3001');
});

wss.on('error', (error) => {
  alert('Erro na conexão com o servidor');
});

process.on('SIGINT', () => {
  wss.clients.forEach((client) => {
    client.close();
  });
  wss.close(() => {
    console.log('\x1b[33m%s\x1b[0m', '👋 Servidor WebSocket encerrado');
    process.exit(0);
  });
});

console.log('Servidor WebSocket rodando em ws://localhost:3001');
