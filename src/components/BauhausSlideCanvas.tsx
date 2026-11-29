import { useState } from 'react';

type Preset = 'kandinsky' | 'dessau' | 'prairie';

const PRESETS: Record<Preset, { label: string; angle: number; shift: number }> = {
  kandinsky: { label: 'Kandinsky', angle: 24, shift: 35 },
  dessau: { label: 'Dessau Grid', angle: 0, shift: 50 },
  prairie: { label: 'Prairie', angle: -12, shift: 78 },
};

export default function BauhausSlideCanvas() {
  const [preset, setPreset] = useState<Preset>('kandinsky');
  const [angle, setAngle] = useState(24);
  const [shift, setShift] = useState(35);

  const applyPreset = (key: Preset) => {
    setPreset(key);
    setAngle(PRESETS[key].angle);
    setShift(PRESETS[key].shift);
  };

  const dx = (shift - 50) * 1.4;

  return (
    <div
      className="my-1 border p-3"
      style={{ borderColor: 'var(--hair-strong)', background: 'var(--bg)' }}
    >
      <div className="font-mono-arch mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span style={{ color: 'var(--red)', fontWeight: 700 }}>
          LIVE MDX COMPONENT // ROTATE &amp; SHIFT ON SLIDE
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(PRESETS) as Preset[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => applyPreset(key)}
              aria-pressed={preset === key}
              className="cursor-pointer border px-2 py-0.5 text-[10px] uppercase"
              style={{
                borderColor: preset === key ? 'var(--ink)' : 'var(--hair)',
                background: preset === key ? 'var(--ink)' : 'transparent',
                color: preset === key ? 'var(--bg)' : 'var(--ink-soft)',
              }}
            >
              {PRESETS[key].label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setAngle((a) => (a + 45) % 360)}
            className="cursor-pointer border px-2 py-0.5 text-[10px] uppercase"
            style={{ borderColor: 'var(--red)', color: 'var(--red)' }}
          >
            +45°
          </button>
        </div>
      </div>

      <svg
        viewBox="0 0 560 165"
        className="block max-h-[175px] w-full border"
        style={{ borderColor: 'var(--hair)', background: 'var(--bg-elev)' }}
        role="img"
        aria-label="Interactive Bauhaus geometric slide composition"
      >
        {/* Subtle Swiss grid hairlines */}
        {[93, 186, 280, 373, 466].map((x) => (
          <line key={x} x1={x} y1={0} x2={x} y2={200} stroke="currentColor" strokeDasharray="3 3" opacity={0.18} />
        ))}
        <line x1={24} y1={164} x2={536} y2={164} stroke="currentColor" strokeWidth={1.5} opacity={0.6} />

        {/* Dynamic geometric sculpture */}
        <g
          style={{
            transformOrigin: '280px 100px',
            transform: `rotate(${angle}deg)`,
            transition: 'transform 0.45s cubic-bezier(0.19, 1, 0.22, 1)',
          }}
        >
          <rect
            x={130 + dx * 0.6}
            y={52}
            width={260}
            height={26}
            fill="var(--red)"
            style={{ transition: 'x 0.35s cubic-bezier(0.19, 1, 0.22, 1)' }}
          />
          <rect
            x={210 - dx * 0.8}
            y={96}
            width={220}
            height={22}
            fill="var(--blue)"
            style={{ transition: 'x 0.35s cubic-bezier(0.19, 1, 0.22, 1)' }}
          />
          <circle
            cx={370 + dx * 0.4}
            cy={106}
            r={34}
            fill="var(--ochre)"
            style={{ transition: 'cx 0.35s cubic-bezier(0.19, 1, 0.22, 1)' }}
          />
          <rect
            x={168}
            y={38}
            width={18}
            height={118}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
          />
        </g>
      </svg>

      <div className="font-mono-arch mt-3 grid grid-cols-1 gap-3 text-[11px] sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span>ROTATION: {angle}°</span>
          <input
            type="range"
            min={0}
            max={360}
            value={angle}
            onChange={(e) => setAngle(Number(e.target.value))}
            style={{ accentColor: 'var(--red)' }}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span>CANTILEVER SHIFT: {shift}%</span>
          <input
            type="range"
            min={0}
            max={100}
            value={shift}
            onChange={(e) => setShift(Number(e.target.value))}
            style={{ accentColor: 'var(--blue)' }}
          />
        </label>
      </div>
    </div>
  );
}
