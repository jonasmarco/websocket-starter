import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ClearEvent,
  DrawEvent,
} from '../types';

const Canvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [color, setColor] = useState('#000000');
  const [lineWidth, setLineWidth] = useState(2);

  useEffect(() => {
    const socket = new WebSocket('ws://localhost:3001');
    socket.onopen = () => console.log('Conectado ao servidor WebSocket');
    socket.onmessage = async (event) => {
      let text: string;
      if (event.data instanceof Blob) {
        text = await event.data.text();
      } else {
        text = event.data;
      }
      try {
        const data = JSON.parse(text) as (DrawEvent | ClearEvent | { type: 'history', history: DrawEvent[] });
        if (data.type === 'draw') {
          drawOnCanvas(data.x, data.y, data.color, data.lineWidth, false);
        } else if (data.type === 'clear') {
          clearCanvas();
        } else if (data.type === 'history') {
          (data.history as DrawEvent[]).forEach((event: DrawEvent) => {
            drawOnCanvas(event.x, event.y, event.color, event.lineWidth, false);
          });
        }
      } catch (error) {
        console.error('Erro ao parsear JSON:', error, text);
      }
    };
    setWs(socket);

    return () => {
      socket.close();
    };
  }, []);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const drawOnCanvas = (x: number, y: number, color: string, lineWidth: number, emit = true) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, lineWidth, 0, Math.PI * 2);
    ctx.fill();

    if (emit && ws && ws.readyState === WebSocket.OPEN) {
      const event: DrawEvent = { type: 'draw', x, y, color, lineWidth };
      ws.send(JSON.stringify(event));
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDrawing(true);
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    drawOnCanvas(x, y, color, lineWidth);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawing) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    drawOnCanvas(x, y, color, lineWidth);
  };

  const handleMouseUp = () => {
    setIsDrawing(false);
  };

  const handleClear = () => {
    clearCanvas();
    if (ws && ws.readyState === WebSocket.OPEN) {
      const event: ClearEvent = { type: 'clear' };
      ws.send(JSON.stringify(event));
    }
  };

  return (
    <div>
      <h2>Quadro Colaborativo</h2>
      <div style={{ marginBottom: '1rem' }}>
        <label>
          Cor:
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        </label>
        <label style={{ marginLeft: '1rem' }}>
          Espessura:
          <input
            type="number"
            value={lineWidth}
            onChange={(e) => setLineWidth(Number(e.target.value))}
            style={{ width: '60px', marginLeft: '0.5rem' }}
          />
        </label>
        <button onClick={handleClear} style={{ marginLeft: '1rem' }}>
          Limpar
        </button>
      </div>
      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        style={{ border: '1px solid #000', width: '100%', maxWidth: 800 }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
    </div>
  );
};

export default Canvas;
