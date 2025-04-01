import React, {
  useEffect,
  useRef,
  useState,
} from 'react';
import { Link } from 'react-router-dom';

const PADDLE_HEIGHT = 100;
const PADDLE_WIDTH = 10;
const BALL_SIZE = 10;
const BALL_SPEED = 5;

interface GameState {
  ball: { x: number; y: number; dx: number; dy: number };
  leftPaddle: number;
  rightPaddle: number;
  leftScore: number;
  rightScore: number;
  gameOver: boolean;
  winner: string | null;
}

const PongGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [gameState, setGameState] = useState<GameState>({
    ball: { x: 400, y: 300, dx: BALL_SPEED, dy: BALL_SPEED },
    leftPaddle: 250,
    rightPaddle: 250,
    leftScore: 0,
    rightScore: 0,
    gameOver: false,
    winner: null
  });
  const [isPlayer1, setIsPlayer1] = useState(false);
  const [waitingPlayer, setWaitingPlayer] = useState(true);

  useEffect(() => {
    const socket = new WebSocket('ws://localhost:3001');

    socket.onopen = () => {
      setWaitingPlayer(true);
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'init') {
          setIsPlayer1(data.isPlayer1);
        } else if (data.type === 'gameState') {
          setGameState(data.state);
          setWaitingPlayer(false);
        } else if (data.type === 'error') {
          alert(data.message);
          window.location.href = '/';
        }
      } catch (error) {
      }
    };

    socket.onerror = () => {
      alert('Erro na conexão com o servidor');
    };

    setWs(socket);

    return () => {
      socket.close();
    };
  }, []);

  const activeKeys = useRef({ up: false, down: false });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!ws || gameState.gameOver) return;
      if (isPlayer1) {
        if (e.key === 'w' || e.key === 'W') {
          activeKeys.current.up = true;
        } else if (e.key === 's' || e.key === 'S') {
          activeKeys.current.down = true;
        }
      } else {
        if (e.key === 'ArrowUp') {
          activeKeys.current.up = true;
        } else if (e.key === 'ArrowDown') {
          activeKeys.current.down = true;
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (!ws || gameState.gameOver) return;
      if (isPlayer1) {
        if (e.key === 'w' || e.key === 'W') {
          activeKeys.current.up = false;
        } else if (e.key === 's' || e.key === 'S') {
          activeKeys.current.down = false;
        }
      } else {
        if (e.key === 'ArrowUp') {
          activeKeys.current.up = false;
        } else if (e.key === 'ArrowDown') {
          activeKeys.current.down = false;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [ws, isPlayer1, gameState.gameOver]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (ws && !gameState.gameOver) {
        if (activeKeys.current.up) {
          ws.send(JSON.stringify({ type: 'move', direction: 'up', isPlayer1 }));
        }
        if (activeKeys.current.down) {
          ws.send(JSON.stringify({ type: 'move', direction: 'down', isPlayer1 }));
        }
      }
    }, 50);
    return () => clearInterval(interval);
  }, [ws, isPlayer1, gameState.gameOver]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Limpar canvas
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Desenhar paddle esquerdo (Jogador 1) com cor azul
    ctx.fillStyle = '#0000FF';
    ctx.fillRect(0, gameState.leftPaddle, PADDLE_WIDTH, PADDLE_HEIGHT);

    // Desenhar paddle direito (Jogador 2) com cor vermelha
    ctx.fillStyle = '#FF0000';
    ctx.fillRect(canvas.width - PADDLE_WIDTH, gameState.rightPaddle, PADDLE_WIDTH, PADDLE_HEIGHT);

    // Desenhar bola com cor amarela e redonda
    ctx.fillStyle = '#FFFF00';
    ctx.beginPath();
    ctx.arc(gameState.ball.x + BALL_SIZE/2, gameState.ball.y + BALL_SIZE/2, BALL_SIZE/2, 0, Math.PI * 2);
    ctx.fill();

    // Desenhar placar com as cores dos jogadores
    ctx.font = '32px Arial';
    ctx.fillStyle = '#0000FF';
    ctx.fillText(gameState.leftScore.toString(), canvas.width / 4, 50);
    ctx.fillStyle = '#FF0000';
    ctx.fillText(gameState.rightScore.toString(), (canvas.width * 3) / 4, 50);

    // Desenhar linha central
    ctx.setLineDash([5, 15]);
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.strokeStyle = '#fff';
    ctx.stroke();

    // Desenhar mensagem de game over
    if (gameState.gameOver && gameState.winner) {
      ctx.font = '48px Arial';
      ctx.fillStyle = '#fff';
      ctx.fillText(`${gameState.winner} venceu!`, canvas.width/2 - 100, canvas.height/2);
    }
  }, [gameState]);

  return (
    <div style={{ textAlign: 'center' }}>
      <h2>Pong Multiplayer</h2>
      {waitingPlayer ? (
        <p>Aguardando outro jogador...</p>
      ) : (
        <>
          {isPlayer1 ? (
            <p style={{ color: '#0000FF' }}>Você é o Jogador 1 (W/S para mover)</p>
          ) : (
            <p style={{ color: '#FF0000' }}>Você é o Jogador 2 (↑/↓ para mover)</p>
          )}
          {gameState.gameOver && (
            <div style={{ marginBottom: '1rem', color: '#ff4444' }}>
              <p>{gameState.winner === "Jogador desconectado" ?
                "Jogador desconectado. O jogo foi encerrado." :
                `${gameState.winner} venceu!`}</p>
            </div>
          )}
        </>
      )}
      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        style={{
          border: '1px solid #fff',
          background: '#000',
          maxWidth: '100%',
          height: 'auto'
        }}
      />
      <div style={{ marginTop: '1rem' }}>
        <Link to="/" className="back-button">Voltar para o Hub</Link>
      </div>
    </div>
  );
};

export default PongGame;
