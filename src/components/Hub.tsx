import { Link } from 'react-router-dom';

const Hub: React.FC = () => {
  return (
    <div className="hub-container">
      <h1>WebSocket Games Hub</h1>
      <div className="games-grid">
        <Link to="/canvas" className="game-card">
          <h2>Quadro Colaborativo</h2>
          <p>Desenhe em tempo real com outros usuários</p>
        </Link>
        <Link to="/pong" className="game-card">
          <h2>Pong Multiplayer</h2>
          <p>Jogue Pong em tempo real</p>
        </Link>
      </div>
    </div>
  );
};

export default Hub;
