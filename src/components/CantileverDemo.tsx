import { useState } from 'react';

export default function CantileverDemo({
  label = 'Cantilever study',
}: { label?: string }) {
  const [cols, setCols] = useState(6);
  const [cantilever, setCantilever] = useState(68);
  const beamW = 140 + (cantilever / 100) * 320;

  return (
    <div
      className="my-8 border-t-2 border-b p-5"
      style={{ borderTopColor: 'var(--red)', borderBottomColor: 'var(--hair-strong)', background: 'var(--bg-elev)' }}
    >
      <div className="font-mono-arch mb-3 flex justify-between text-[11px] font-semibold" style={{ color: 'var(--red)' }}>
        <span>{label}</span>
        <span>SPAN {Math.round(beamW)}PX</span>
      </div>

      <svg viewBox="0 0 560 170" className="w-full border" style={{ borderColor: 'var(--hair)', background: 'var(--bg)' }}>
        {Array.from({ length: cols - 1 }).map((_, i) => {
          const x = (560 / cols) * (i + 1);
          return <line key={i} x1={x} y1={0} x2={x} y2={170} stroke="currentColor" strokeDasharray="3 3" opacity={0.22} />;
        })}
        <line x1={16} y1={148} x2={544} y2={148} stroke="currentColor" strokeWidth={1.5} />
        <rect x={110} y={84} width={52} height={64} fill="currentColor" opacity={0.16} />
        <rect x={64} y={58} width={beamW} height={26} fill="var(--red)" />
        <rect x={148} y={92} width={Math.max(100, beamW * 0.65)} height={16} fill="var(--blue)" />
      </svg>

      <div className="font-mono-arch mt-4 grid grid-cols-2 gap-4 text-[11px]">
        <label className="flex flex-col gap-1">
          <span>COLUMNS: {cols}</span>
          <input type="range" min={3} max={12} value={cols} onChange={(e) => setCols(Number(e.target.value))} />
        </label>
        <label className="flex flex-col gap-1">
          <span>CANTILEVER: {cantilever}%</span>
          <input type="range" min={20} max={95} value={cantilever} onChange={(e) => setCantilever(Number(e.target.value))} />
        </label>
      </div>
    </div>
  );
}
