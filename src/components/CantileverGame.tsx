import { useEffect, useRef, useState } from 'react';

export default function CantileverGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const stateRef = useRef({ x: 40, w: 180, vx: 3.4, stack: [{ x: 160, y: 340, w: 180, color: '#141413' }] });

  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem('atelier_cantilever_best') || 0));
    } catch {}
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      s.x += s.vx;
      if (s.x <= 12 || s.x + s.w >= canvas.width - 12) s.vx *= -1;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      s.stack.forEach((b) => {
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, 26);
      });
      ctx.fillStyle = '#B83A2D';
      ctx.fillRect(s.x, s.stack[s.stack.length - 1].y - 28, s.w, 26);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const drop = () => {
    const s = stateRef.current;
    const prev = s.stack[s.stack.length - 1];
    const left = Math.max(s.x, prev.x);
    const right = Math.min(s.x + s.w, prev.x + prev.w);
    const overlap = right - left;
    if (overlap <= 4) {
      stateRef.current = { x: 40, w: 180, vx: 3.4, stack: [{ x: 160, y: 340, w: 180, color: '#141413' }] };
      setScore(0);
      return;
    }
    const palette = ['#B83A2D', '#1D4ED8', '#C68B2C', '#141413'];
    const nextScore = s.stack.length;
    s.stack.push({ x: left, y: prev.y - 28, w: overlap, color: palette[nextScore % palette.length] });
    s.w = overlap;
    setScore(nextScore);
    if (nextScore > best) {
      setBest(nextScore);
      try { localStorage.setItem('atelier_cantilever_best', String(nextScore)); } catch {}
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-12">
      <div className="border md:col-span-8" style={{ borderColor: 'var(--hair-strong)', background: 'var(--bg-elev)' }}>
        <canvas ref={canvasRef} width={520} height={380} onClick={drop} className="block w-full cursor-pointer" />
      </div>
      <div className="font-mono-arch flex flex-col gap-4 md:col-span-4">
        <div>STORIES: <strong className="text-2xl">{score}</strong></div>
        <div>BEST: <strong className="text-2xl" style={{ color: 'var(--red)' }}>{best}</strong></div>
        <button type="button" onClick={drop} className="cursor-pointer border px-4 py-3 text-xs font-semibold" style={{ background: 'var(--ink)', color: 'var(--bg)' }}>
          DROP BEAM
        </button>
      </div>
    </div>
  );
}
