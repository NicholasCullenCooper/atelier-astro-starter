import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type TileType = 'solar' | 'crop' | 'water' | 'wind';
type CellValue = TileType | 'rock' | null;
type GameMode = 'freeform' | 'daily';

const TOOLS: TileType[] = ['solar', 'crop', 'water', 'wind'];

const TILE_INFO: Record<TileType, { icon: string; label: string; key: string; rule: string; accent: string; tint: string }> = {
  solar: { icon: '☀', label: 'Solar', key: '1', rule: '+2 · +2 next to Wind', accent: 'var(--ochre)', tint: 'rgba(209,142,31,0.18)' },
  crop: { icon: '🌿', label: 'Crop', key: '2', rule: '+2 · +3 next to Water', accent: 'var(--blue)', tint: 'rgba(40,116,91,0.2)' },
  water: { icon: '💧', label: 'Water', key: '3', rule: '+1 · boosts Crops', accent: '#3B82A0', tint: 'rgba(59,130,160,0.2)' },
  wind: { icon: '🌀', label: 'Wind', key: '4', rule: '+2 · boosts Solar', accent: 'var(--red)', tint: 'rgba(196,93,62,0.18)' },
};

function tileScore(grid: CellValue[], i: number): number {
  const t = grid[i];
  if (!t || t === 'rock') return 0;
  const r = Math.floor(i / 4);
  const c = i % 4;
  const neighbors: CellValue[] = [];
  if (r > 0) neighbors.push(grid[i - 4]);
  if (r < 3) neighbors.push(grid[i + 4]);
  if (c > 0) neighbors.push(grid[i - 1]);
  if (c < 3) neighbors.push(grid[i + 1]);

  if (t === 'solar') return 2 + neighbors.filter((n) => n === 'wind').length * 2;
  if (t === 'crop') return 2 + neighbors.filter((n) => n === 'water').length * 3;
  if (t === 'water') return 1;
  return 2;
}

function computeHarmony(grid: CellValue[]) {
  let total = 0;
  for (let i = 0; i < 16; i++) total += tileScore(grid, i);
  return total;
}

function makeFreeformGrid(): CellValue[] {
  const init: CellValue[] = Array(16).fill(null);
  init[5] = 'water';
  init[6] = 'crop';
  init[9] = 'solar';
  init[10] = 'wind';
  return init;
}

function makeDailyGrid(dateKey: string): CellValue[] {
  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) seed = (seed * 31 + dateKey.charCodeAt(i)) >>> 0;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const grid: CellValue[] = Array(16).fill(null);
  const rocks = new Set<number>();
  while (rocks.size < 3) rocks.add(Math.floor(nextRand() * 16));
  rocks.forEach((idx) => { grid[idx] = 'rock'; });
  return grid;
}

export default function SungridGame() {
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const audioRef = useRef<AudioContext | null>(null);
  const [mode, setMode] = useState<GameMode>('freeform');
  const [tool, setTool] = useState<TileType>('solar');
  const [muted, setMuted] = useState(false);
  const [best, setBest] = useState(0);
  const [dailyBest, setDailyBest] = useState(0);
  const [grid, setGrid] = useState<CellValue[]>(() => makeFreeformGrid());
  const [history, setHistory] = useState<CellValue[][]>([]);
  const [status, setStatus] = useState(
    'Click any terrace plot to plant or clear a module. Pair Water beside Crops and Wind beside Solar for synergy.'
  );

  const score = computeHarmony(grid);
  const activeBest = mode === 'daily' ? dailyBest : best;

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem('sunstead_sungrid_best') || 0);
      const savedDaily = Number(localStorage.getItem(`sunstead_sungrid_daily_${today}`) || 0);
      setBest(Math.max(saved, score));
      setDailyBest(savedDaily);
    } catch {}
  }, [today]);

  const playMarimba = useCallback((freq: number) => {
    if (muted) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioRef.current) audioRef.current = new Ctx();
      const ctx = audioRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.11, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.22);
    } catch {}
  }, [muted]);

  const switchMode = (nextMode: GameMode) => {
    setMode(nextMode);
    setHistory([]);
    if (nextMode === 'daily') {
      setGrid(makeDailyGrid(today));
      setStatus(`Daily Terrace (${today}): 3 limestone outcrops locked. Maximize harmony around them!`);
    } else {
      setGrid(makeFreeformGrid());
      setStatus('Freeform terrace: click any plot to design an optimal 4×4 micro-grid.');
    }
  };

  const togglePlot = (idx: number) => {
    if (grid[idx] === 'rock') return;
    setHistory((h) => [...h.slice(-24), grid]);
    const next = [...grid];
    next[idx] = next[idx] === tool ? null : tool;
    setGrid(next);
    const nextScore = computeHarmony(next);

    if (mode === 'daily') {
      if (nextScore > dailyBest) {
        setDailyBest(nextScore);
        try { localStorage.setItem(`sunstead_sungrid_daily_${today}`, String(nextScore)); } catch {}
      }
    } else if (nextScore > best) {
      setBest(nextScore);
      try { localStorage.setItem('sunstead_sungrid_best', String(nextScore)); } catch {}
    }

    playMarimba(next[idx] ? 330 + (nextScore % 12) * 26 : 220);
    setStatus(
      next[idx] && next[idx] !== 'rock'
        ? `Planted ${TILE_INFO[next[idx] as TileType].label} on Plot ${idx + 1} — Homestead Harmony: ${nextScore}.`
        : `Cleared Plot ${idx + 1} — Homestead Harmony: ${nextScore}.`
    );
  };

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      setGrid(h[h.length - 1]);
      return h.slice(0, -1);
    });
  }, []);

  const clearField = useCallback(() => {
    setHistory((h) => [...h.slice(-24), grid]);
    setGrid(mode === 'daily' ? makeDailyGrid(today) : Array(16).fill(null));
    setStatus(mode === 'daily' ? `Reset Daily Terrace (${today}).` : 'Field cleared. Design a fresh terraced micro-grid.');
    playMarimba(246.94);
  }, [grid, mode, today, playMarimba]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, textarea, select, dialog[open]')) return;
      const k = e.key.toLowerCase();
      if (k >= '1' && k <= '4') setTool(TOOLS[Number(k) - 1]);
      else if (k === 'z') { e.preventDefault(); undo(); }
      else if (k === 'r') { e.preventDefault(); clearField(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, clearField]);

  return (
    <div className="mt-6 grid gap-6 md:grid-cols-12">
      <div className="flex flex-col gap-3 md:col-span-7">
        <div className="flex items-center justify-between gap-2">
          <div className="font-mono-arch flex gap-1.5 text-[11px]" role="group" aria-label="Sungrid mode">
            <button
              type="button"
              onClick={() => switchMode('freeform')}
              aria-pressed={mode === 'freeform'}
              className="cursor-pointer border px-3 py-1 uppercase"
              style={{
                borderColor: mode === 'freeform' ? 'var(--ink)' : 'var(--hair)',
                background: mode === 'freeform' ? 'var(--ink)' : 'var(--bg)',
                color: mode === 'freeform' ? 'var(--bg)' : 'var(--ink-soft)',
              }}
            >
              Freeform 4×4
            </button>
            <button
              type="button"
              onClick={() => switchMode('daily')}
              aria-pressed={mode === 'daily'}
              className="cursor-pointer border px-3 py-1 uppercase"
              style={{
                borderColor: mode === 'daily' ? 'var(--blue)' : 'var(--hair)',
                background: mode === 'daily' ? 'var(--blue)' : 'var(--bg)',
                color: mode === 'daily' ? '#fff' : 'var(--ink-soft)',
              }}
            >
              Daily Seed · {today}
            </button>
          </div>
          <span className="font-mono-arch text-[10px]" style={{ color: 'var(--mute)' }}>
            KEYS 1–4 · Z UNDO · R RESET
          </span>
        </div>

        <div
          className="grid grid-cols-4 gap-3 rounded-2xl border p-5"
          style={{ borderColor: 'var(--hair-strong)', background: 'var(--bg-elev)' }}
          role="grid"
          aria-label="4 by 4 solarpunk terrace farm grid"
        >
          {grid.map((cell, idx) => {
            if (cell === 'rock') {
              return (
                <div
                  key={idx}
                  className="font-mono-arch flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border text-[10px]"
                  style={{
                    borderColor: 'var(--hair-strong)',
                    background: 'color-mix(in srgb, var(--ink) 10%, var(--bg))',
                    color: 'var(--mute)',
                  }}
                >
                  <span className="text-lg leading-none">▲</span>
                  <span>OUTCROP</span>
                </div>
              );
            }
            const info = cell ? TILE_INFO[cell] : null;
            const pts = tileScore(grid, idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => togglePlot(idx)}
                className="font-mono-arch relative flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border text-[11px] transition-transform hover:-translate-y-0.5"
                style={{
                  borderColor: info ? info.accent : 'var(--hair)',
                  background: info ? info.tint : 'var(--bg)',
                  color: 'var(--ink)',
                }}
              >
                {info && (
                  <span
                    className="absolute top-1.5 right-2 text-[10px] font-bold"
                    style={{ color: info.accent }}
                  >
                    +{pts}
                  </span>
                )}
                <span className="text-2xl leading-none" style={{ opacity: info ? 1 : 0.28 }}>
                  {info ? info.icon : '+'}
                </span>
                <span>{info ? info.label : `Plot ${idx + 1}`}</span>
              </button>
            );
          })}
        </div>
      </div>

      <aside
        className="flex flex-col gap-5 rounded-2xl border p-5 md:col-span-5"
        style={{ borderColor: 'var(--hair-strong)', background: 'var(--bg-elev)' }}
      >
        <div className="grid grid-cols-2 gap-4 border-b pb-4" style={{ borderColor: 'var(--hair)' }}>
          <div>
            <div className="font-mono-arch text-[11px]" style={{ color: 'var(--mute)' }}>HARMONY</div>
            <div className="font-display text-4xl font-bold">{score}</div>
          </div>
          <div>
            <div className="font-mono-arch text-[11px]" style={{ color: 'var(--mute)' }}>
              {mode === 'daily' ? 'DAILY BEST' : 'BEST (LOCAL)'}
            </div>
            <div className="font-display text-4xl font-bold" style={{ color: 'var(--blue)' }}>{activeBest}</div>
          </div>
        </div>

        <div>
          <div className="font-mono-arch mb-2 text-[11px] font-semibold" style={{ color: 'var(--blue)' }}>
            SELECT TERRACE MODULE
          </div>
          <div className="grid grid-cols-2 gap-2">
            {TOOLS.map((key) => {
              const item = TILE_INFO[key];
              const active = tool === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTool(key)}
                  aria-pressed={active}
                  className="font-mono-arch cursor-pointer rounded-xl border p-2.5 text-left text-[11px]"
                  style={{
                    borderColor: active ? item.accent : 'var(--hair)',
                    background: active ? item.tint : 'var(--bg)',
                    color: 'var(--ink)',
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span>{item.icon} {item.label}</span>
                    <span className="text-[10px]" style={{ color: 'var(--mute)' }}>[{item.key}]</span>
                  </div>
                  <div className="mt-0.5 text-[10px]" style={{ color: 'var(--mute)' }}>{item.rule}</div>
                </button>
              );
            })}
          </div>
        </div>

        <p className="m-0 text-xs leading-relaxed" style={{ color: 'var(--ink-soft)' }} role="status">
          {status}
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={undo}
            disabled={!history.length}
            className="font-mono-arch cursor-pointer rounded-full border px-4 py-2 text-[11px] uppercase"
            style={{ borderColor: 'var(--hair-strong)', color: 'var(--ink)', opacity: history.length ? 1 : 0.45 }}
          >
            Undo [Z]
          </button>
          <button
            type="button"
            onClick={clearField}
            className="font-mono-arch cursor-pointer rounded-full border px-4 py-2 text-[11px] font-semibold uppercase"
            style={{ background: 'var(--red)', borderColor: 'var(--red)', color: '#F6F2E7' }}
          >
            Reset [R]
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-pressed={muted}
            className="font-mono-arch cursor-pointer rounded-full border px-4 py-2 text-[11px] uppercase"
            style={{ borderColor: 'var(--hair-strong)', color: 'var(--ink)' }}
          >
            {muted ? 'Chimes: Off' : 'Chimes: On'}
          </button>
        </div>
      </aside>
    </div>
  );
}
