import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type Mirror = '/' | '\\' | null;
type Dir = 'N' | 'E' | 'S' | 'W';

interface Puzzle {
  id: string;
  name: string;
  par: number;
  size: number;
  entry: { r: number; c: number; dir: Dir };
  exit: { r: number; c: number };
  columns: [number, number][];
  nooks: [number, number][];
}

const LEVELS: Puzzle[] = [
  {
    id: 'lvl-1',
    name: '01 · Clerestory Bend',
    par: 2,
    size: 6,
    entry: { r: 1, c: 0, dir: 'E' },
    exit: { r: 4, c: 5 },
    columns: [[1, 4], [3, 2]],
    nooks: [[1, 2], [4, 2]],
  },
  {
    id: 'lvl-2',
    name: '02 · Courtyard Switchback',
    par: 4,
    size: 6,
    entry: { r: 0, c: 1, dir: 'S' },
    exit: { r: 5, c: 4 },
    columns: [[2, 1], [3, 3], [1, 4]],
    nooks: [[3, 1], [3, 4], [1, 3]],
  },
  {
    id: 'lvl-3',
    name: '03 · Reading Gallery',
    par: 4,
    size: 6,
    entry: { r: 4, c: 0, dir: 'E' },
    exit: { r: 0, c: 5 },
    columns: [[4, 3], [2, 2], [0, 3]],
    nooks: [[4, 1], [1, 1], [1, 4]],
  },
  {
    id: 'lvl-4',
    name: '04 · Pavilion Cloister',
    par: 5,
    size: 6,
    entry: { r: 2, c: 0, dir: 'E' },
    exit: { r: 2, c: 5 },
    columns: [[2, 2], [2, 3], [0, 4], [4, 1]],
    nooks: [[0, 1], [0, 3], [4, 3], [4, 5]],
  },
  {
    id: 'lvl-5',
    name: '05 · Double Atrium',
    par: 6,
    size: 6,
    entry: { r: 5, c: 0, dir: 'E' },
    exit: { r: 0, c: 0 },
    columns: [[5, 3], [3, 1], [2, 4], [1, 2]],
    nooks: [[5, 2], [3, 4], [0, 4], [0, 2]],
  },
];

function buildDailyPuzzle(): Puzzle {
  const today = new Date().toISOString().slice(0, 10);
  let seed = 0;
  for (let i = 0; i < today.length; i++) seed = (seed * 31 + today.charCodeAt(i)) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // Construct a guaranteed-solvable 3-turn path on 6x6
  const r1 = 1 + Math.floor(rand() * 4);
  const c1 = 1 + Math.floor(rand() * 2);
  const r2 = r1 < 3 ? 4 : 1;
  const c2 = 3 + Math.floor(rand() * 2);
  const r3 = r2 === 4 ? 1 : 4;

  const pathSet = new Set<string>();
  const markSeg = (ar: number, ac: number, br: number, bc: number) => {
    const dr = Math.sign(br - ar);
    const dc = Math.sign(bc - ac);
    let r = ar;
    let c = ac;
    pathSet.add(`${r},${c}`);
    while (r !== br || c !== bc) {
      r += dr;
      c += dc;
      pathSet.add(`${r},${c}`);
    }
  };
  markSeg(r1, 0, r1, c1);
  markSeg(r1, c1, r2, c1);
  markSeg(r2, c1, r2, c2);
  markSeg(r2, c2, r3, c2);
  markSeg(r3, c2, r3, 5);

  const columns: [number, number][] = [];
  for (let tries = 0; tries < 40 && columns.length < 4; tries++) {
    const cr = Math.floor(rand() * 6);
    const cc = Math.floor(rand() * 6);
    if (!pathSet.has(`${cr},${cc}`) && !columns.some(([x, y]) => x === cr && y === cc)) {
      columns.push([cr, cc]);
    }
  }

  return {
    id: `daily-${today}`,
    name: `Daily · ${today}`,
    par: 4,
    size: 6,
    entry: { r: r1, c: 0, dir: 'E' },
    exit: { r: r3, c: 5 },
    columns,
    nooks: [
      [Math.round((r1 + r2) / 2), c1],
      [r2, Math.round((c1 + c2) / 2)],
      [Math.round((r2 + r3) / 2), c2],
    ],
  };
}

function reflect(dir: Dir, mirror: Mirror): Dir {
  if (!mirror) return dir;
  if (mirror === '/') {
    if (dir === 'E') return 'N';
    if (dir === 'N') return 'E';
    if (dir === 'W') return 'S';
    return 'W';
  }
  if (dir === 'E') return 'S';
  if (dir === 'S') return 'E';
  if (dir === 'W') return 'N';
  return 'W';
}

function step(r: number, c: number, dir: Dir): [number, number] {
  if (dir === 'N') return [r - 1, c];
  if (dir === 'S') return [r + 1, c];
  if (dir === 'E') return [r, c + 1];
  return [r, c - 1];
}

function traceBeam(puzzle: Puzzle, mirrors: Mirror[]) {
  const colSet = new Set(puzzle.columns.map(([r, c]) => `${r},${c}`));
  const nookSet = new Set(puzzle.nooks.map(([r, c]) => `${r},${c}`));
  const litNooks = new Set<string>();
  const points: [number, number][] = [];
  const visited = new Set<string>();

  let r = puzzle.entry.r;
  let c = puzzle.entry.c;
  let dir = puzzle.entry.dir;

  // Start point at outer edge of entry cell
  const startEdge: [number, number] =
    dir === 'E' ? [c, r + 0.5] : dir === 'W' ? [c + 1, r + 0.5] : dir === 'S' ? [c + 0.5, r] : [c + 0.5, r + 1];
  points.push(startEdge);

  let reachedExit = false;

  for (let steps = 0; steps < 64; steps++) {
    if (r < 0 || r >= puzzle.size || c < 0 || c >= puzzle.size) break;
    if (colSet.has(`${r},${c}`)) break;

    const stateKey = `${r},${c},${dir}`;
    if (visited.has(stateKey)) break;
    visited.add(stateKey);

    points.push([c + 0.5, r + 0.5]);

    if (nookSet.has(`${r},${c}`)) litNooks.add(`${r},${c}`);

    if (r === puzzle.exit.r && c === puzzle.exit.c) {
      reachedExit = true;
      break;
    }

    const m = mirrors[r * puzzle.size + c];
    dir = reflect(dir, m);
    const [nr, nc] = step(r, c, dir);

    if (nr < 0 || nr >= puzzle.size || nc < 0 || nc >= puzzle.size || colSet.has(`${nr},${nc}`)) {
      const endPt: [number, number] =
        dir === 'E' ? [c + 1, r + 0.5] : dir === 'W' ? [c, r + 0.5] : dir === 'S' ? [c + 0.5, r + 1] : [c + 0.5, r];
      points.push(endPt);
      break;
    }

    r = nr;
    c = nc;
  }

  return {
    points,
    litNooks,
    reachedExit,
    solved: reachedExit && litNooks.size === puzzle.nooks.length,
  };
}

export default function LightwellGame() {
  const dailyPuzzle = useMemo(() => buildDailyPuzzle(), []);
  const allPuzzles = useMemo(() => [...LEVELS, dailyPuzzle], [dailyPuzzle]);

  const [levelIdx, setLevelIdx] = useState(0);
  const puzzle = allPuzzles[levelIdx];
  const [mirrors, setMirrors] = useState<Mirror[]>(() => Array(36).fill(null));
  const [history, setHistory] = useState<Mirror[][]>([]);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [muted, setMuted] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('atelier_lightwell_solved');
      if (raw) setSolvedIds(JSON.parse(raw));
    } catch {}
  }, []);

  const playChime = useCallback((freqs: number[], dur = 0.18) => {
    if (muted) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioRef.current) audioRef.current = new Ctx();
      const ctx = audioRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const start = ctx.currentTime + idx * 0.045;
        osc.frequency.setValueAtTime(f, start);
        gain.gain.setValueAtTime(0.08, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur);
      });
    } catch {}
  }, [muted]);

  const trace = useMemo(() => traceBeam(puzzle, mirrors), [puzzle, mirrors]);
  const mirrorCount = mirrors.filter(Boolean).length;

  useEffect(() => {
    if (trace.solved && !solvedIds.includes(puzzle.id)) {
      const next = [...solvedIds, puzzle.id];
      setSolvedIds(next);
      try {
        localStorage.setItem('atelier_lightwell_solved', JSON.stringify(next));
        localStorage.setItem('atelier_lightwell_best', String(next.length));
      } catch {}
      playChime([523.25, 659.25, 783.99, 1046.5], 0.28);
    }
  }, [trace.solved, puzzle.id, solvedIds, playChime]);

  const isLockedTile = (r: number, c: number) => {
    if (r === puzzle.entry.r && c === puzzle.entry.c) return true;
    if (r === puzzle.exit.r && c === puzzle.exit.c) return true;
    if (puzzle.columns.some(([cr, cc]) => cr === r && cc === c)) return true;
    if (puzzle.nooks.some(([nr, nc]) => nr === r && nc === c)) return true;
    return false;
  };

  const cycleTile = (r: number, c: number) => {
    if (isLockedTile(r, c)) return;
    const idx = r * puzzle.size + c;
    setHistory((h) => [...h.slice(-24), mirrors]);
    const next = [...mirrors];
    const cur = next[idx];
    next[idx] = cur === null ? '/' : cur === '/' ? '\\' : null;
    setMirrors(next);
    playChime([next[idx] === '/' ? 440 : next[idx] === '\\' ? 523.25 : 293.66], 0.11);
  };

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      setMirrors(h[h.length - 1]);
      return h.slice(0, -1);
    });
  }, []);

  const resetLevel = useCallback(() => {
    setHistory([]);
    setMirrors(Array(36).fill(null));
  }, []);

  const selectLevel = (idx: number) => {
    setLevelIdx(idx);
    setHistory([]);
    setMirrors(Array(36).fill(null));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, textarea, select, dialog[open]')) return;
      const k = e.key.toLowerCase();
      if (k === 'z') { e.preventDefault(); undo(); }
      else if (k === 'r') { e.preventDefault(); resetLevel(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, resetLevel]);

  const polylinePoints = trace.points.map(([x, y]) => `${x * 80},${y * 80}`).join(' ');

  return (
    <div className="mt-6 grid gap-6 md:grid-cols-12">
      <div
        className="relative flex items-center justify-center border p-4 md:col-span-7"
        style={{ borderColor: 'var(--hair-strong)', background: 'var(--bg-elev)' }}
      >
        <div className="relative aspect-square w-full max-w-[480px]">
          {/* Floorplan Grid */}
          <div
            className="grid h-full w-full grid-cols-6 grid-rows-6 border"
            style={{ borderColor: 'var(--hair-strong)', background: 'var(--bg)' }}
            role="grid"
            aria-label="Lightwell 6 by 6 architectural floorplan"
          >
            {Array.from({ length: 36 }).map((_, idx) => {
              const r = Math.floor(idx / 6);
              const c = idx % 6;
              const isEntry = r === puzzle.entry.r && c === puzzle.entry.c;
              const isExit = r === puzzle.exit.r && c === puzzle.exit.c;
              const isCol = puzzle.columns.some(([cr, cc]) => cr === r && cc === c);
              const isNook = puzzle.nooks.some(([nr, nc]) => nr === r && nc === c);
              const lit = trace.litNooks.has(`${r},${c}`);
              const m = mirrors[idx];
              const locked = isLockedTile(r, c);

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => cycleTile(r, c)}
                  disabled={locked}
                  aria-label={`Row ${r + 1} Column ${c + 1}${isCol ? ' Column' : isNook ? ' Reading Nook' : m ? ` Mirror ${m}` : ''}`}
                  className="relative flex items-center justify-center border transition-colors"
                  style={{
                    borderColor: 'var(--hair)',
                    background: isCol
                      ? 'var(--ink)'
                      : isNook && lit
                        ? 'color-mix(in srgb, var(--ochre) 28%, var(--bg))'
                        : isExit && trace.reachedExit
                          ? 'color-mix(in srgb, var(--blue) 22%, var(--bg))'
                          : 'transparent',
                    cursor: locked ? 'default' : 'pointer',
                  }}
                >
                  {isEntry && (
                    <span className="font-mono-arch text-[10px] font-bold" style={{ color: 'var(--ochre)' }}>
                      SUN
                    </span>
                  )}
                  {isExit && (
                    <span
                      className="font-mono-arch rounded-full border px-1.5 py-0.5 text-[9px] font-bold"
                      style={{
                        borderColor: trace.reachedExit ? 'var(--blue)' : 'var(--hair-strong)',
                        color: trace.reachedExit ? 'var(--blue)' : 'var(--mute)',
                      }}
                    >
                      OCULUS
                    </span>
                  )}
                  {isNook && (
                    <span
                      className="font-mono-arch text-[10px] font-bold"
                      style={{ color: lit ? 'var(--ochre)' : 'var(--mute)' }}
                    >
                      {lit ? '☀ LIT' : '◇ NOOK'}
                    </span>
                  )}
                  {m && (
                    <span
                      className="block h-[3px] w-[72%]"
                      style={{
                        background: 'var(--blue)',
                        transform: m === '/' ? 'rotate(-45deg)' : 'rotate(45deg)',
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Live SVG Sunbeam Overlay */}
          <svg
            viewBox="0 0 480 480"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <polyline
              points={polylinePoints}
              fill="none"
              stroke="var(--ochre)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.88"
            />
            <polyline
              points={polylinePoints}
              fill="none"
              stroke="#fff4cc"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.95"
            />
          </svg>
        </div>
      </div>

      <aside
        className="flex flex-col gap-5 border-t-2 pt-5 md:col-span-5"
        style={{ borderColor: 'var(--ink)' }}
      >
        <div className="grid grid-cols-3 gap-3 border-b pb-4" style={{ borderColor: 'var(--hair)' }}>
          <div>
            <div className="font-mono-arch text-[10px]" style={{ color: 'var(--mute)' }}>MIRRORS</div>
            <div className="font-display text-3xl font-bold">{mirrorCount}</div>
          </div>
          <div>
            <div className="font-mono-arch text-[10px]" style={{ color: 'var(--mute)' }}>PAR</div>
            <div className="font-display text-3xl font-bold" style={{ color: 'var(--blue)' }}>{puzzle.par}</div>
          </div>
          <div>
            <div className="font-mono-arch text-[10px]" style={{ color: 'var(--mute)' }}>NOOKS</div>
            <div className="font-display text-3xl font-bold" style={{ color: 'var(--ochre)' }}>
              {trace.litNooks.size}/{puzzle.nooks.length}
            </div>
          </div>
        </div>

        <div>
          <div className="font-mono-arch mb-2 text-[11px] font-semibold" style={{ color: 'var(--blue)' }}>
            FLOORPLAN STUDIES ({solvedIds.length}/{allPuzzles.length} SOLVED)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {allPuzzles.map((lvl, idx) => {
              const active = idx === levelIdx;
              const done = solvedIds.includes(lvl.id);
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => selectLevel(idx)}
                  aria-pressed={active}
                  className="font-mono-arch cursor-pointer border px-2.5 py-2 text-left text-[11px]"
                  style={{
                    borderColor: active ? 'var(--ink)' : 'var(--hair)',
                    background: active ? 'var(--ink)' : 'var(--bg)',
                    color: active ? 'var(--bg)' : 'var(--ink)',
                  }}
                >
                  {done ? '✓ ' : ''}{lvl.name}
                </button>
              );
            })}
          </div>
        </div>

        <p className="font-mono-arch m-0 text-xs leading-relaxed" style={{ color: 'var(--ink-soft)' }} role="status">
          {trace.solved
            ? `SOLVED IN ${mirrorCount} MIRRORS (PAR ${puzzle.par}). ${levelIdx < allPuzzles.length - 1 ? 'Advance to the next floorplan study.' : 'All floorplans illuminated!'}`
            : 'Click any open floor tile to cycle 45° brass louvers (/ → \\ → clear). Light every Reading Nook and reach the Oculus.'}
        </p>

        <div className="flex flex-wrap gap-2">
          {trace.solved && levelIdx < allPuzzles.length - 1 && (
            <button
              type="button"
              onClick={() => selectLevel(levelIdx + 1)}
              className="font-mono-arch cursor-pointer border px-4 py-2 text-[11px] font-semibold uppercase"
              style={{ background: 'var(--blue)', borderColor: 'var(--blue)', color: '#fff' }}
            >
              Next Study →
            </button>
          )}
          <button
            type="button"
            onClick={undo}
            disabled={!history.length}
            className="font-mono-arch cursor-pointer border px-3 py-2 text-[11px] uppercase"
            style={{ borderColor: 'var(--hair-strong)', opacity: history.length ? 1 : 0.45 }}
          >
            Undo [Z]
          </button>
          <button
            type="button"
            onClick={resetLevel}
            className="font-mono-arch cursor-pointer border px-3 py-2 text-[11px] uppercase"
            style={{ borderColor: 'var(--hair-strong)' }}
          >
            Reset [R]
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-pressed={muted}
            className="font-mono-arch cursor-pointer border px-3 py-2 text-[11px] uppercase"
            style={{ borderColor: 'var(--hair-strong)' }}
          >
            {muted ? 'Audio: Off' : 'Audio: On'}
          </button>
        </div>

        <div className="font-mono-arch border-t pt-3 text-[10px]" style={{ borderColor: 'var(--hair)', color: 'var(--mute)' }}>
          KEYS // CLICK TILE TO CYCLE LOUVER · Z UNDO · R RESET · DAILY SEEDED PUZZLE
        </div>
      </aside>
    </div>
  );
}
