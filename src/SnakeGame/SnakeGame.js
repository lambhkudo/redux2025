import React, { useRef, useEffect, useState } from 'react';
import './SnakeGame.css';

const GRID = 20;

const DIRS = {
  UP:    { x: 0,  y: -1 },
  DOWN:  { x: 0,  y:  1 },
  LEFT:  { x: -1, y:  0 },
  RIGHT: { x: 1,  y:  0 },
};

const OPPOSITE = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' };

function randomFood(snake) {
  let pos;
  do {
    pos = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
  } while (snake.some(s => s.x === pos.x && s.y === pos.y));
  return pos;
}

function getSpeed(score) {
  return Math.max(80, 200 - Math.floor(score / 30) * 15);
}

function getCellSize() {
  return Math.floor(Math.min(window.innerWidth - 32, 380) / GRID);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
}

export default function SnakeGame() {
  const canvasRef   = useRef(null);
  const stateRef    = useRef(null);
  const intervalRef = useRef(null);
  const tickRef     = useRef(null);
  const touchRef    = useRef(null);

  const [status,    setStatus]    = useState('idle');
  const [score,     setScore]     = useState(0);
  const [highScore, setHighScore] = useState(() =>
    parseInt(localStorage.getItem('snakeHS') || '0')
  );

  function drawFrame() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx  = canvas.getContext('2d');
    const cell = getCellSize();
    const size = cell * GRID;
    canvas.width  = size;
    canvas.height = size;

    ctx.fillStyle = '#0f0f23';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID; i++) {
      ctx.beginPath(); ctx.moveTo(i * cell, 0);    ctx.lineTo(i * cell, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * cell);    ctx.lineTo(size, i * cell); ctx.stroke();
    }

    if (!stateRef.current) return;
    const { snake, food } = stateRef.current;

    const fx = food.x * cell + cell / 2;
    const fy = food.y * cell + cell / 2;
    const fr = cell / 2 - 2;
    const fg = ctx.createRadialGradient(fx - 1, fy - 1, 1, fx, fy, fr);
    fg.addColorStop(0, '#ff7675');
    fg.addColorStop(1, '#d63031');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fill();

    snake.forEach((seg, i) => {
      const x = seg.x * cell + 1;
      const y = seg.y * cell + 1;
      const w = cell - 2;
      const h = cell - 2;
      if (i === 0) {
        const hg = ctx.createLinearGradient(x, y, x + w, y + h);
        hg.addColorStop(0, '#74b9ff');
        hg.addColorStop(1, '#0984e3');
        ctx.fillStyle = hg;
      } else {
        ctx.fillStyle = `rgba(0, 184, 79, ${Math.max(0.3, 1 - (i / snake.length) * 0.55)})`;
      }
      roundRect(ctx, x, y, w, h, 4);
    });
  }

  tickRef.current = () => {
    const state = stateRef.current;
    if (!state || state.over) return;

    state.dir = state.nextDir;
    const d    = DIRS[state.dir];
    const head = state.snake[0];
    const next = { x: head.x + d.x, y: head.y + d.y };

    if (next.x < 0 || next.x >= GRID || next.y < 0 || next.y >= GRID) {
      endGame(state.score);
      return;
    }
    if (state.snake.slice(0, -1).some(s => s.x === next.x && s.y === next.y)) {
      endGame(state.score);
      return;
    }

    const ate = next.x === state.food.x && next.y === state.food.y;
    state.snake = [next, ...state.snake];
    if (!ate) {
      state.snake.pop();
    } else {
      state.score += 10;
      state.food = randomFood(state.snake);
      setScore(state.score);
      clearInterval(intervalRef.current);
      intervalRef.current = setInterval(() => tickRef.current(), getSpeed(state.score));
    }
    drawFrame();
  };

  function endGame(finalScore) {
    clearInterval(intervalRef.current);
    stateRef.current.over = true;
    setStatus('over');
    const saved = parseInt(localStorage.getItem('snakeHS') || '0');
    if (finalScore > saved) {
      setHighScore(finalScore);
      localStorage.setItem('snakeHS', finalScore.toString());
    }
  }

  function startGame() {
    const snake = [{ x: 10, y: 10 }];
    stateRef.current = {
      snake,
      food:    randomFood(snake),
      dir:     'RIGHT',
      nextDir: 'RIGHT',
      score:   0,
      over:    false,
    };
    setScore(0);
    setStatus('playing');
    clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => tickRef.current(), getSpeed(0));
    drawFrame();
  }

  function changeDir(d) {
    const state = stateRef.current;
    if (!state || state.over) return;
    if (OPPOSITE[d] !== state.dir) state.nextDir = d;
  }

  useEffect(() => {
    drawFrame();
    const onKey = (e) => {
      const map = {
        ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
        w: 'UP', s: 'DOWN', a: 'LEFT', d: 'RIGHT',
      };
      if (map[e.key]) { changeDir(map[e.key]); e.preventDefault(); }
    };
    const onResize = () => drawFrame();
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      clearInterval(intervalRef.current);
    };
  }, []); // eslint-disable-line

  function onTouchStart(e) {
    e.preventDefault();
    touchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }

  function onTouchEnd(e) {
    if (!touchRef.current) return;
    const dx = e.changedTouches[0].clientX - touchRef.current.x;
    const dy = e.changedTouches[0].clientY - touchRef.current.y;
    touchRef.current = null;
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
    changeDir(Math.abs(dx) > Math.abs(dy)
      ? (dx > 0 ? 'RIGHT' : 'LEFT')
      : (dy > 0 ? 'DOWN'  : 'UP'));
  }

  return (
    <div className="sg-root">
      <h1 className="sg-title">🐍 Rắn Săn Mồi</h1>

      <div className="sg-scoreboard">
        <div className="sg-score-box">
          <span className="sg-score-label">Điểm</span>
          <span className="sg-score-value">{score}</span>
        </div>
        <div className="sg-score-box">
          <span className="sg-score-label">Kỷ lục</span>
          <span className="sg-score-value">{highScore}</span>
        </div>
      </div>

      <div
        className="sg-canvas-wrap"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <canvas ref={canvasRef} className="sg-canvas" />

        {status === 'idle' && (
          <div className="sg-overlay">
            <div className="sg-overlay-box">
              <div className="sg-overlay-emoji">🐍</div>
              <h2>Rắn Săn Mồi</h2>
              <p>Điều khiển rắn ăn mồi<br />để ghi điểm cao nhất!</p>
              <p className="sg-hint">📱 Vuốt màn hình hoặc nhấn D-pad</p>
              <button className="sg-btn" onClick={startGame}>▶ Bắt Đầu</button>
            </div>
          </div>
        )}

        {status === 'over' && (
          <div className="sg-overlay">
            <div className="sg-overlay-box">
              <div className="sg-overlay-emoji">💀</div>
              <h2>Game Over!</h2>
              <p>Điểm của bạn: <strong>{score}</strong></p>
              {score > 0 && score >= highScore && (
                <p className="sg-record">🏆 Kỷ lục mới!</p>
              )}
              <button className="sg-btn" onClick={startGame}>↩ Chơi Lại</button>
            </div>
          </div>
        )}
      </div>

      <div className="sg-dpad">
        <div className="sg-dpad-row">
          <button className="sg-dpad-btn" onClick={() => changeDir('UP')}>▲</button>
        </div>
        <div className="sg-dpad-row">
          <button className="sg-dpad-btn" onClick={() => changeDir('LEFT')}>◀</button>
          <div className="sg-dpad-center" />
          <button className="sg-dpad-btn" onClick={() => changeDir('RIGHT')}>▶</button>
        </div>
        <div className="sg-dpad-row">
          <button className="sg-dpad-btn" onClick={() => changeDir('DOWN')}>▼</button>
        </div>
      </div>

      <p className="sg-footer">⌨️ Desktop: Arrow keys / WASD</p>
    </div>
  );
}
