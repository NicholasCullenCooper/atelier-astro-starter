import { useCallback, useEffect, useRef, useState } from 'react';

type TileType = 'solar' | 'crop' | 'water' | 'wind';

const TILE_INFO: Record<TileType, { icon: string; label: string; rule: string; accent: string; tint: string }> = {
  solar: { icon: '☀', label: 'Solar', rule: '+2 · +2 next to Wind', accent: 'var(--ochre)', tint: 'rgba(209,142,31,0.18)' },
  crop: { icon: '🌿', label: 'Crop', rule: '+2 · +3 next to Water', accent: 'var(--blue)', tint: 'rgba(40,116,91,0.2)' },
  water: { icon: '💧', label: 'Water', rule: '+1 · boosts Crops', accent: '#3B82A0', tint: 'rgba(59,130,160,0.2)' },
  wind: { icon: '🌀', label: 'Wind', rule: '+2 · boosts Solar', accent: 'var(--red)', tint: 'rgba(196,93,62,0.18)' },
};

function computeHarmony(grid: (TileType | null)[]) {
  let total = 0;
  for (let i = 0; i < 16; i++) {
    const t = grid[i];
    if (!t) continue;
    const r = Math.floor(i / 4);
    const c = i % 4;
    const neighbors: (TileType | null)[] = [];
    if (r > 0) neighbors.push(grid[i - 4]);
    if (r < 3) neighbors.push(grid[i + 4]);
    if (c > 0) neighbors.push(grid[i - 1]);
    if (c < 3) neighbors.push(grid[i + 1]);

    if (t === 'solar') total += 2 + neighbors.filter((n) => n === 'wind').length * 2;
    if (t === 'crop') total += 2 + neighbors.filter((n) => n === 'water').length * 3;
    if (t === 'water') total += 1;
    if (t === 'wind') total += 2;
  }
  return total;
}

export default function SungridGame() {
  const audioRef = useRef<AudioContext | null>(null);
  const [tool, setTool] = useState<TileType>('solar');
  const [muted, setMuted] = useState(false);
  const [best, setBest] = useState(0);
  const [grid, setGrid] = useState<(TileType | null)[]>(() => {
    const init: (TileType | null)[] = Array(16).fill(null);
    init[5] = 'water';
    init[6] = 'crop';
    init[9] = 'solar';
    init[10] = 'wind';
    return init;
  });
  const [status, setStatus] = useState(
    'Click any terrace plot to plant or clear a module. Pair Water beside Crops and Wind beside Solar for synergy.'
  );

  const score = computeHarmony(grid);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem('sunstead_sungrid_best') || 0);
      setBest(Math.max(saved, score));
    } catch {}
  }, []);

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

  const togglePlot = (idx: number) => {
    const next = [...grid];
    next[idx] = next[idx] === tool ? null : tool;
    setGrid(next);
    const nextScore = computeHarmony(next);
    if (nextScore > best) {
      setBest(nextScore);
      try { localStorage.setItem('sunstead_sungrid_best', String(nextScore)); } catch {}
    }
    playMarimba(next[idx] ? 330 + (nextScore % 12) * 26 : 220);
    setStatus(
      next[idx]
        ? `Planted ${TILE_INFO[next[idx]!].label} on Plot ${idx + 1} — Homestead Harmony: ${nextScore}.`
        : `Cleared Plot ${idx + 1} — Homestead Harmony: ${nextScore}.`
    );
  };

  const clearField = () => {
    setGrid(Array(16).fill(null));
    setStatus('Field cleared. Design a fresh terraced micro-grid.');
    playMarimba(246.94);
  };

  return (
    <div className="mt-6 grid gap-6 md:grid-cols-12">
      <div
        className="grid grid-cols-4 gap-3 rounded-2xl border p-5 md:col-span-7"
        style={{ borderColor: 'var(--hair-strong)', background: 'var(--bg-elev)' }}
        role="grid"
        aria-label="4 by 4 solarpunk terrace farm grid"
      >
        {grid.map((cell, idx) => {
          const info = cell ? TILE_INFO[cell] : null;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => togglePlot(idx)}
              className="font-mono-arch flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border text-[11px] transition-transform hover:-translate-y-0.5"
              style={{
                borderColor: info ? info.accent : 'var(--hair)',
                background: info ? info.tint : 'var(--bg)',
                color: 'var(--ink)',
              }}
            >
              <span className="text-2xl leading-none" style={{ opacity: info ? 1 : 0.28 }}>
                {info ? info.icon : '+'}
              </span>
              <span>{info ? info.label : `Plot ${idx + 1}`}</span>
            </button>
          );
        })}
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
            <div className="font-mono-arch text-[11px]" style={{ color: 'var(--mute)' }}>BEST (LOCAL)</div>
            <div className="font-display text-4xl font-bold" style={{ color: 'var(--blue)' }}>{best}</div>
          </div>
        </div>

        <div>
          <div className="font-mono-arch mb-2 text-[11px] font-semibold" style={{ color: 'var(--blue)' }}>
            SELECT TERRACE MODULE
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(TILE_INFO) as TileType[]).map((key) => {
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
                  <div>{item.icon} {item.label}</div>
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
            onClick={clearField}
            className="font-mono-arch cursor-pointer rounded-full border px-4 py-2 text-[11px] font-semibold uppercase"
            style={{ background: 'var(--red)', borderColor: 'var(--red)', color: '#F6F2E7' }}
          >
            Clear Field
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
