import { useState } from 'react';

export default function SwissPosterLab() {
  const [tracking, setTracking] = useState(-45); // -0.045em
  const [scale, setScale] = useState(1.35);
  const [cols, setCols] = useState(6);
  const [showGrid, setShowGrid] = useState(true);
  const [aligned, setAligned] = useState(true);

  const applyBroken = () => {
    setTracking(65);
    setScale(0.95);
    setCols(5);
    setAligned(false);
    setShowGrid(false);
  };

  const applySwiss = () => {
    setTracking(-45);
    setScale(1.35);
    setCols(6);
    setAligned(true);
    setShowGrid(true);
  };

  const trackingEm = (tracking / 1000).toFixed(3);
  const isBalanced = aligned && tracking <= -15 && scale >= 1.2;

  return (
    <div
      className="my-8 border-t-2 border-b p-5"
      style={{
        borderTopColor: 'var(--red)',
        borderBottomColor: 'var(--hair-strong)',
        background: 'var(--bg-elev)',
      }}
    >
      <div className="font-mono-arch mb-4 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span style={{ color: 'var(--red)', fontWeight: 700 }}>
          INTERACTIVE LAB // SWISS POSTER &amp; OPTICAL BALANCE
        </span>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={applySwiss}
            className="cursor-pointer border px-2.5 py-1 text-[10px] uppercase"
            style={{
              borderColor: isBalanced ? 'var(--ink)' : 'var(--hair)',
              background: isBalanced ? 'var(--ink)' : 'transparent',
              color: isBalanced ? 'var(--bg)' : 'var(--ink-soft)',
            }}
          >
            Swiss Locked
          </button>
          <button
            type="button"
            onClick={applyBroken}
            className="cursor-pointer border px-2.5 py-1 text-[10px] uppercase"
            style={{
              borderColor: !isBalanced ? 'var(--red)' : 'var(--hair)',
              background: !isBalanced ? 'var(--red)' : 'transparent',
              color: !isBalanced ? '#fff' : 'var(--ink-soft)',
            }}
          >
            Break Layout
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            aria-pressed={showGrid}
            className="cursor-pointer border px-2.5 py-1 text-[10px] uppercase"
            style={{
              borderColor: showGrid ? 'var(--blue)' : 'var(--hair)',
              color: showGrid ? 'var(--blue)' : 'var(--ink-soft)',
            }}
          >
            {showGrid ? 'Grid: On' : 'Grid: Off'}
          </button>
        </div>
      </div>

      {/* Live Poster Canvas */}
      <div
        className="relative overflow-hidden border p-6 sm:p-8"
        style={{
          borderColor: 'var(--hair-strong)',
          background: 'var(--bg)',
          minHeight: '290px',
        }}
      >
        {showGrid && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 grid gap-3 px-6 sm:px-8"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((_, i) => (
              <span
                key={i}
                style={{
                  borderLeft: '1px dashed rgba(184,58,45,0.22)',
                  borderRight: '1px dashed rgba(184,58,45,0.22)',
                }}
              />
            ))}
          </div>
        )}

        <div className="relative z-10 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--hair-strong)' }}>
            <span className="font-mono-arch text-[11px]" style={{ color: 'var(--mute)' }}>
              ZÜRICH // 1958 — EXHIBITION NO. 04
            </span>
            <span className="inline-block h-3 w-12" style={{ background: 'var(--red)' }} />
          </div>

          <div
            style={{
              paddingLeft: aligned ? '0' : '11%',
              transition: 'padding-left 0.35s cubic-bezier(0.19, 1, 0.22, 1)',
            }}
          >
            <div
              className="font-display font-bold uppercase"
              style={{
                fontSize: `${(2.3 * scale).toFixed(2)}rem`,
                lineHeight: 0.94,
                letterSpacing: `${trackingEm}em`,
                color: 'var(--ink)',
                transition: 'font-size 0.25s ease, letter-spacing 0.25s ease',
              }}
            >
              GRID &amp;
              <br />
              <span style={{ color: 'var(--red)' }}>RHYTHM</span>
            </div>
          </div>

          <div
            className="grid gap-4 border-t pt-4 sm:grid-cols-2"
            style={{
              borderColor: 'var(--hair)',
              marginLeft: aligned ? '0' : '6%',
              transition: 'margin-left 0.35s cubic-bezier(0.19, 1, 0.22, 1)',
            }}
          >
            <p className="m-0 text-xs leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
              Tight display tracking binds letters into a single architectural beam; aligned baselines eliminate visual static.
            </p>
            <div className="font-mono-arch flex items-end justify-between text-[11px]" style={{ color: 'var(--blue)' }}>
              <span>{cols}-COL MODULE</span>
              <span>{trackingEm}EM</span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Sliders + Diagnostic */}
      <div className="font-mono-arch mt-4 grid grid-cols-1 gap-4 text-[11px] sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span>TRACKING: {trackingEm}em</span>
          <input
            type="range"
            min={-65}
            max={90}
            value={tracking}
            onChange={(e) => setTracking(Number(e.target.value))}
            style={{ accentColor: 'var(--red)' }}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span>DISPLAY SCALE: {scale.toFixed(2)}×</span>
          <input
            type="range"
            min={0.85}
            max={1.65}
            step={0.05}
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            style={{ accentColor: 'var(--blue)' }}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span>COLUMNS: {cols}</span>
          <input
            type="range"
            min={3}
            max={12}
            value={cols}
            onChange={(e) => setCols(Number(e.target.value))}
            style={{ accentColor: 'var(--ochre)' }}
          />
        </label>
      </div>

      <div
        className="font-mono-arch mt-4 border-t pt-3 text-[11px]"
        style={{
          borderColor: 'var(--hair)',
          color: isBalanced ? 'var(--blue)' : 'var(--red)',
        }}
      >
        DIAGNOSTIC //{' '}
        {isBalanced
          ? `OPTICAL LOCK — TIGHT DISPLAY BEAM ON ${cols}-COLUMN MODULE`
          : 'TENSION BROKEN — DRAG TRACKING NEGATIVE & CLICK "SWISS LOCKED" TO RESTORE ALIGNMENT'}
      </div>
    </div>
  );
}
