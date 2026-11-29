import { useCallback, useEffect, useRef, useState } from 'react';

interface Beam {
  x: number;
  y: number;
  w: number;
  color: string;
  perfect?: boolean;
}

interface Debris {
  x: number;
  y: number;
  w: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  color: string;
  alpha: number;
}

interface Flash {
  x: number;
  y: number;
  w: number;
  alpha: number;
}

const PALETTE = ['#B83A2D', '#1D4ED8', '#C68B2C', '#2E2D29'];
const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
const BEAM_H = 26;
const METERS_PER_STORY = 3.2;

export default function CantileverGame() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<AudioContext | null>(null);

  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [muted, setMuted] = useState(false);
  const [status, setStatus] = useState(
    'Click the canvas or press Space to drop each Bauhaus beam. Perfect locks trigger a resonance streak.'
  );

  const mutedRef = useRef(false);
  const pausedRef = useRef(false);
  const gameOverRef = useRef(false);
  const bestRef = useRef(0);
  const bestStreakRef = useRef(0);

  const worldRef = useRef<{
    w: number;
    h: number;
    baseW: number;
    stack: Beam[];
    moving: { x: number; y: number; w: number; vx: number; color: string } | null;
    debris: Debris[];
    flashes: Flash[];
    cameraY: number;
    targetCamY: number;
    streak: number;
  }>({
    w: 600,
    h: 460,
    baseW: 210,
    stack: [],
    moving: null,
    debris: [],
    flashes: [],
    cameraY: 0,
    targetCamY: 0,
    streak: 0,
  });

  useEffect(() => {
    try {
      const savedBest = Number(localStorage.getItem('atelier_cantilever_best') || 0);
      const savedStreak = Number(localStorage.getItem('atelier_cantilever_streak') || 0);
      bestRef.current = savedBest;
      bestStreakRef.current = savedStreak;
      setBest(savedBest);
      setBestStreak(savedStreak);
    } catch {}
  }, []);

  const playTone = useCallback((freq: number, dur = 0.14, type: OscillatorType = 'triangle', vol = 0.12) => {
    if (mutedRef.current) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioRef.current) audioRef.current = new Ctx();
      const ctx = audioRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {}
  }, []);

  const spawnNext = useCallback(() => {
    const world = worldRef.current;
    const prev = world.stack[world.stack.length - 1];
    const stories = world.stack.length - 1;
    const dir = world.stack.length % 2 === 0 ? 1 : -1;
    const speed = Math.min(7.8, 2.7 + stories * 0.21);
    world.moving = {
      x: dir === 1 ? 24 : Math.max(24, world.w - prev.w - 24),
      y: prev.y - BEAM_H,
      w: prev.w,
      vx: dir * speed,
      color: PALETTE[stories % PALETTE.length],
    };
  }, []);

  const resetGame = useCallback(() => {
    const world = worldRef.current;
    const baseW = Math.min(220, Math.max(140, Math.round(world.w * 0.38)));
    world.baseW = baseW;
    world.stack = [
      {
        x: Math.round((world.w - baseW) / 2),
        y: world.h - 54,
        w: baseW,
        color: '#141413',
      },
    ];
    world.debris = [];
    world.flashes = [];
    world.cameraY = 0;
    world.targetCamY = 0;
    world.streak = 0;
    pausedRef.current = false;
    gameOverRef.current = false;
    setPaused(false);
    setGameOver(false);
    setScore(0);
    setStreak(0);
    setStatus('Align each Bauhaus beam over the plinth. Perfect locks (3+) widen your span.');
    spawnNext();
  }, [spawnNext]);

  const dropBeam = useCallback(() => {
    if (pausedRef.current || gameOverRef.current) return;
    const world = worldRef.current;
    if (!world.moving || !world.stack.length) return;

    const moving = world.moving;
    const prev = world.stack[world.stack.length - 1];
    const overlapLeft = Math.max(moving.x, prev.x);
    const overlapRight = Math.min(moving.x + moving.w, prev.x + prev.w);
    const overlapW = overlapRight - overlapLeft;

    if (overlapW <= 3) {
      gameOverRef.current = true;
      setGameOver(true);
      world.debris.push({
        x: moving.x,
        y: moving.y,
        w: moving.w,
        vx: moving.vx * 0.35,
        vy: 1.5,
        rot: 0,
        vr: moving.vx > 0 ? 0.04 : -0.04,
        color: moving.color,
        alpha: 1,
      });
      world.moving = null;
      playTone(110, 0.34, 'sawtooth', 0.1);
      const stories = world.stack.length - 1;
      setStatus(`STRUCTURAL COLLAPSE AT ${stories} STORIES (${(stories * METERS_PER_STORY).toFixed(1)}M). Export your blueprint or press R to rebuild.`);
      return;
    }

    const diff = Math.abs(moving.x - prev.x);
    let placedX = overlapLeft;
    let placedW = overlapW;
    let isPerfect = false;

    if (diff <= 6) {
      isPerfect = true;
      world.streak += 1;
      placedX = prev.x;
      placedW = prev.w;

      // Structural bonus: 3+ perfect streak gently widens beam up to baseW
      if (world.streak >= 3 && placedW < world.baseW) {
        const bonus = Math.min(10, world.baseW - placedW);
        placedX = Math.max(24, placedX - bonus / 2);
        placedW += bonus;
      }

      world.flashes.push({ x: placedX, y: moving.y, w: placedW, alpha: 0.95 });
      const note = PENTATONIC[(world.stack.length - 1) % PENTATONIC.length];
      playTone(note, 0.18, 'triangle', 0.13);
      playTone(note * 1.5, 0.22, 'sine', 0.07);
    } else {
      world.streak = 0;
      const cutX = moving.x < prev.x ? moving.x : overlapRight;
      const cutW = moving.w - overlapW;
      const cutDir = moving.x < prev.x ? -1 : 1;
      if (cutW > 1) {
        world.debris.push({
          x: cutX,
          y: moving.y,
          w: cutW,
          vx: cutDir * (1.2 + Math.random() * 1.2),
          vy: 0.8,
          rot: 0,
          vr: cutDir * 0.055,
          color: moving.color,
          alpha: 0.9,
        });
      }
      const note = PENTATONIC[(world.stack.length - 1) % PENTATONIC.length];
      playTone(note * 0.85, 0.11, 'triangle', 0.1);
    }

    world.stack.push({
      x: placedX,
      y: moving.y,
      w: placedW,
      color: moving.color,
      perfect: isPerfect,
    });

    const nextScore = world.stack.length - 1;
    setScore(nextScore);
    setStreak(world.streak);

    if (nextScore > bestRef.current) {
      bestRef.current = nextScore;
      setBest(nextScore);
      try { localStorage.setItem('atelier_cantilever_best', String(nextScore)); } catch {}
    }
    if (world.streak > bestStreakRef.current) {
      bestStreakRef.current = world.streak;
      setBestStreak(world.streak);
      try { localStorage.setItem('atelier_cantilever_streak', String(world.streak)); } catch {}
    }

    setStatus(
      isPerfect
        ? `PERFECT LOCK ×${world.streak} // ELEVATION +${(nextScore * METERS_PER_STORY).toFixed(1)}M`
        : `BEAM SHEARED (${Math.round(placedW)}PX SPAN) // STORY ${nextScore}`
    );

    const targetCam = Math.max(0, world.h * 0.44 - moving.y);
    world.targetCamY = targetCam;
    spawnNext();
  }, [playTone, spawnNext]);

  const togglePause = useCallback(() => {
    if (gameOverRef.current) return;
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
  }, []);

  const toggleMute = useCallback(() => {
    mutedRef.current = !mutedRef.current;
    setMuted(mutedRef.current);
  }, []);

  // Export finished/current tower as a crisp Swiss Architectural Elevation PNG
  const exportBlueprint = useCallback(() => {
    const world = worldRef.current;
    if (!world.stack.length) return;
    const isSlate = document.documentElement.dataset.theme === 'slate';
    const stories = world.stack.length - 1;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = 900;
    exportCanvas.height = 1120;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    const bg = isSlate ? '#121312' : '#F3EFE6';
    const ink = isSlate ? '#F3EFE6' : '#141413';
    const mute = isSlate ? '#948E82' : '#6B675E';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // Subtle 12-col grid
    ctx.strokeStyle = isSlate ? 'rgba(243,239,230,0.08)' : 'rgba(20,20,19,0.08)';
    ctx.lineWidth = 1;
    for (let x = 60; x <= 840; x += 65) {
      ctx.beginPath(); ctx.moveTo(x, 120); ctx.lineTo(x, 970); ctx.stroke();
    }

    // Header
    ctx.fillStyle = '#B83A2D';
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillText('ATELIER // 01 — CANTILEVER ELEVATION STUDY', 60, 68);
    ctx.fillStyle = ink;
    ctx.font = '700 40px "Space Grotesk", sans-serif';
    ctx.fillText(`${stories} STORIES · ${(stories * METERS_PER_STORY).toFixed(1)}M`, 60, 114);

    // Scale & center the entire stack
    const towerH = world.stack.length * BEAM_H;
    const availH = 780;
    const scale = Math.min(1.35, availH / Math.max(180, towerH));
    const groundY = 950;
    const centerX = 450;
    const worldCenterX = world.w / 2;

    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(60, groundY); ctx.lineTo(840, groundY); ctx.stroke();

    world.stack.forEach((b, i) => {
      const bw = b.w * scale;
      const bh = (BEAM_H - 2) * scale;
      const bx = centerX + (b.x - worldCenterX) * scale;
      const by = groundY - (i + 1) * BEAM_H * scale;
      ctx.fillStyle = i === 0 && isSlate ? '#EAE4D7' : b.color;
      ctx.fillRect(bx, by, bw, bh);
    });

    // Footer colophon
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(60, 1020); ctx.lineTo(840, 1020); ctx.stroke();
    ctx.fillStyle = mute;
    ctx.font = '500 14px "JetBrains Mono", monospace';
    ctx.fillText(`BEST STREAK: ×${bestStreakRef.current}   ·   RECORD: ${bestRef.current} STORIES`, 60, 1054);
    ctx.fillText(new Date().toISOString().slice(0, 10), 740, 1054);

    const link = document.createElement('a');
    link.download = `cantilever-${stories}-stories.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
    setStatus(`Exported architectural elevation poster (${stories} stories).`);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = wrap.clientWidth || 600;
      const h = wrap.clientHeight || 460;
      worldRef.current.w = w;
      worldRef.current.h = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!worldRef.current.stack.length) resetGame();
    };

    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    const loop = () => {
      const world = worldRef.current;
      const { w, h } = world;
      const isSlate = document.documentElement.dataset.theme === 'slate';

      if (!pausedRef.current) {
        if (world.moving && !gameOverRef.current) {
          world.moving.x += world.moving.vx;
          if (world.moving.x <= 16) {
            world.moving.x = 16;
            world.moving.vx = Math.abs(world.moving.vx);
          }
          if (world.moving.x + world.moving.w >= w - 16) {
            world.moving.x = w - 16 - world.moving.w;
            world.moving.vx = -Math.abs(world.moving.vx);
          }
        }

        world.cameraY += (world.targetCamY - world.cameraY) * 0.1;

        world.debris.forEach((d) => {
          d.x += d.vx;
          d.y += d.vy;
          d.vy += 0.38;
          d.rot += d.vr;
          d.alpha = Math.max(0, d.alpha - 0.012);
        });
        world.debris = world.debris.filter((d) => d.alpha > 0.02 && d.y < h + 400);

        world.flashes.forEach((f) => {
          f.alpha = Math.max(0, f.alpha - 0.04);
        });
        world.flashes = world.flashes.filter((f) => f.alpha > 0.02);
      }

      // Draw architectural background & grid
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = isSlate ? 'rgba(243,239,230,0.08)' : 'rgba(20,20,19,0.08)';
      ctx.lineWidth = 1;
      for (let gx = 48; gx < w; gx += 48) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      const gridOffsetY = world.cameraY % 48;
      for (let gy = gridOffsetY; gy < h; gy += 48) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      ctx.save();
      ctx.translate(0, world.cameraY);

      // Ground datum line
      const groundY = h - 28;
      ctx.strokeStyle = isSlate ? '#F3EFE6' : '#141413';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(16, groundY); ctx.lineTo(w - 16, groundY); ctx.stroke();

      // Elevation ruler ticks every 5 stories
      ctx.fillStyle = isSlate ? '#948E82' : '#6B675E';
      ctx.font = '500 10px "JetBrains Mono", monospace';
      const maxLabelStories = Math.max(15, world.stack.length + 6);
      for (let s = 0; s <= maxLabelStories; s += 5) {
        const ly = groundY - s * BEAM_H;
        ctx.fillText(`+${(s * METERS_PER_STORY).toFixed(0)}M`, 14, ly - 3);
      }

      // Stacked beams
      world.stack.forEach((b, i) => {
        ctx.fillStyle = i === 0 && isSlate ? '#EAE4D7' : b.color;
        ctx.fillRect(b.x, b.y, b.w, BEAM_H - 2);
        if (b.perfect) {
          ctx.fillStyle = '#E2A83B';
          ctx.fillRect(b.x, b.y, 4, BEAM_H - 2);
        }
      });

      // Perfect lock flash rings
      world.flashes.forEach((f) => {
        ctx.strokeStyle = `rgba(226, 168, 59, ${f.alpha})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(f.x - (1 - f.alpha) * 14, f.y - (1 - f.alpha) * 6, f.w + (1 - f.alpha) * 28, BEAM_H - 2 + (1 - f.alpha) * 12);
      });

      // Moving beam
      if (world.moving) {
        ctx.fillStyle = world.moving.color;
        ctx.fillRect(world.moving.x, world.moving.y, world.moving.w, BEAM_H - 2);
        ctx.strokeStyle = isSlate ? '#F3EFE6' : '#141413';
        ctx.lineWidth = 1.25;
        ctx.strokeRect(world.moving.x, world.moving.y, world.moving.w, BEAM_H - 2);
      }

      // Rotating sheared debris
      world.debris.forEach((d) => {
        ctx.save();
        ctx.globalAlpha = d.alpha;
        ctx.translate(d.x + d.w / 2, d.y + (BEAM_H - 2) / 2);
        ctx.rotate(d.rot);
        ctx.fillStyle = d.color;
        ctx.fillRect(-d.w / 2, -(BEAM_H - 2) / 2, d.w, BEAM_H - 2);
        ctx.restore();
      });

      ctx.restore();

      if (pausedRef.current) {
        ctx.fillStyle = isSlate ? 'rgba(18,19,18,0.68)' : 'rgba(243,239,230,0.72)';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = isSlate ? '#F3EFE6' : '#141413';
        ctx.font = '700 26px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED // PRESS P TO RESUME', w / 2, h / 2);
        ctx.textAlign = 'left';
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);

    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof Element && e.target.closest('input, textarea, select, dialog[open]')) return;
      if (e.code === 'Space' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (gameOverRef.current) resetGame();
        else dropBeam();
      } else if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        togglePause();
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        resetGame();
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKey);
    };
  }, [dropBeam, resetGame, togglePause]);

  return (
    <div className="mt-6 grid gap-6 md:grid-cols-12">
      <div
        ref={wrapRef}
        className="relative h-[460px] border md:col-span-8"
        style={{ borderColor: 'var(--hair-strong)', background: 'var(--bg-elev)' }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.preventDefault();
            if (gameOverRef.current) resetGame();
            else dropBeam();
          }}
          className="block h-full w-full cursor-pointer touch-manipulation"
          aria-label="Cantilever beam stacking game canvas"
        />
      </div>

      <aside
        className="flex flex-col gap-5 border-t-2 pt-5 md:col-span-4"
        style={{ borderColor: 'var(--ink)' }}
      >
        <div className="grid grid-cols-2 gap-4 border-b pb-4" style={{ borderColor: 'var(--hair)' }}>
          <div>
            <div className="font-mono-arch text-[11px]" style={{ color: 'var(--mute)' }}>STORIES</div>
            <div className="font-display text-4xl font-bold tracking-tight">{score}</div>
          </div>
          <div>
            <div className="font-mono-arch text-[11px]" style={{ color: 'var(--mute)' }}>RECORD</div>
            <div className="font-display text-4xl font-bold tracking-tight" style={{ color: 'var(--red)' }}>{best}</div>
          </div>
          <div>
            <div className="font-mono-arch text-[11px]" style={{ color: 'var(--mute)' }}>ELEVATION</div>
            <div className="font-mono-arch text-sm font-semibold">+{(score * METERS_PER_STORY).toFixed(1)}M</div>
          </div>
          <div>
            <div className="font-mono-arch text-[11px]" style={{ color: 'var(--mute)' }}>LOCK STREAK</div>
            <div className="font-mono-arch text-sm font-semibold" style={{ color: streak >= 3 ? 'var(--ochre)' : 'var(--ink)' }}>
              ×{streak} (BEST ×{bestStreak})
            </div>
          </div>
        </div>

        <p className="font-mono-arch m-0 text-xs leading-relaxed" style={{ color: 'var(--ink-soft)' }} role="status">
          {status}
        </p>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={gameOver ? resetGame : dropBeam}
            disabled={paused}
            className="font-mono-arch cursor-pointer border px-4 py-3 text-xs font-semibold uppercase"
            style={{
              background: gameOver ? 'var(--red)' : 'var(--ink)',
              borderColor: gameOver ? 'var(--red)' : 'var(--ink)',
              color: gameOver ? '#fff' : 'var(--bg)',
              opacity: paused ? 0.5 : 1,
            }}
          >
            {gameOver ? 'Rebuild Tower [Space]' : 'Drop Beam [Space]'}
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={togglePause}
              disabled={gameOver}
              className="font-mono-arch cursor-pointer border px-2 py-2 text-[11px] uppercase"
              style={{ borderColor: 'var(--hair-strong)', opacity: gameOver ? 0.45 : 1 }}
            >
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={resetGame}
              className="font-mono-arch cursor-pointer border px-2 py-2 text-[11px] uppercase"
              style={{ borderColor: 'var(--hair-strong)' }}
            >
              Restart
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-pressed={muted}
              className="font-mono-arch cursor-pointer border px-2 py-2 text-[11px] uppercase"
              style={{
                borderColor: muted ? 'var(--red)' : 'var(--hair-strong)',
                color: muted ? 'var(--red)' : 'var(--ink)',
              }}
            >
              {muted ? 'Mute' : 'Audio'}
            </button>
          </div>

          <button
            type="button"
            onClick={exportBlueprint}
            disabled={score === 0}
            className="font-mono-arch cursor-pointer border px-3 py-2.5 text-[11px] uppercase"
            style={{
              borderColor: 'var(--blue)',
              color: 'var(--blue)',
              opacity: score === 0 ? 0.45 : 1,
            }}
          >
            Export Blueprint PNG
          </button>
        </div>

        <div className="font-mono-arch border-t pt-3 text-[10px]" style={{ borderColor: 'var(--hair)', color: 'var(--mute)' }}>
          KEYS // SPACE DROP · P PAUSE · R RESTART · ZERO BACKEND
        </div>
      </aside>
    </div>
  );
}
