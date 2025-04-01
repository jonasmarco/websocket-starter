import {
  BrowserRouter,
  Route,
  Routes,
} from 'react-router-dom';

import './App.css';
import Canvas from './components/Canvas';
import Hub from './components/Hub';
import PongGame from './components/PongGame';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Hub />} />
        <Route path="/canvas" element={<Canvas />} />
        <Route path="/pong" element={<PongGame />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
