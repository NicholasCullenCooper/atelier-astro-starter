import { useEffect, useRef, useState } from 'react';
import { playTick } from '../lib/tactile-audio';
import { createSlideWidgetSync } from '../lib/slide-sync';

interface ScrubNumberProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (next: number) => void;
  color?: string;
}

export function ScrubNumber({
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  color = 'var(--blue)',
}: ScrubNumberProps) {
  const startX = useRef(0);
  const startVal = useRef(value);
  const lastEmitted = useRef(value);
  const [dragging, setDragging] = useState(false);

  const clampStep = (raw: number) => {
    const snapped = Math.round(raw / step) * step;
    const clamped = Math.max(min, Math.min(max, snapped));
    return Number(clamped.toFixed(2));
  };

  const onPointerDown = (e: React.PointerEvent<HTMLSpanElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    startX.current = e.clientX;
    startVal.current = value;
    lastEmitted.current = value;
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (!dragging) return;
    const dx = e.clientX - startX.current;
    const pixelsPerStep = 10;
    const next = clampStep(startVal.current + (dx / pixelsPerStep) * step);
    if (next !== lastEmitted.current) {
      lastEmitted.current = next;
      onChange(next);
      playTick(500 + ((next - min) / Math.max(1, max - min)) * 340);
    }
  };

  const onPointerUp = () => setDragging(false);

  const onKeyDown = (e: React.KeyboardEvent<HTMLSpanElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = clampStep(value + step);
      onChange(next);
      playTick(680);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = clampStep(value - step);
      onChange(next);
      playTick(520);
    }
  };

  return (
    <span
      role="slider"
      tabIndex={0}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      title="Drag horizontally or use arrow keys to adjust"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      className="font-mono-arch"
      style={{
        display: 'inline-flex',
        alignItems: 'baseline',
        gap: '0.15rem',
        padding: '0.02rem 0.36rem',
        margin: '0 0.1rem',
        borderBottom: `2px dashed ${color}`,
        background: dragging ? color : 'var(--bg-elev)',
        color: dragging ? '#fff' : color,
        fontWeight: 700,
        fontSize: '0.92em',
        cursor: 'ew-resize',
        userSelect: 'none',
        touchAction: 'none',
        transition: 'background-color 0.12s ease, color 0.12s ease',
      }}
    >
      {value}
      {unit}
    </span>
  );
}

export default function ReactiveProseLab({ syncId = 'reactive-prose' }: { syncId?: string }) {
  const [panels, setPanels] = useState(8);
  const [sunHours, setSunHours] = useState(5.5);
  const [dailyDraw, setDailyDraw] = useState(11);
  const syncRef = useRef<{ broadcast: (v: { panels: number; sunHours: number; dailyDraw: number }) => void } | null>(null);

  useEffect(() => {
    const sync = createSlideWidgetSync<{ panels: number; sunHours: number; dailyDraw: number }>(syncId, (r) => {
      setPanels(r.panels);
      setSunHours(r.sunHours);
      setDailyDraw(r.dailyDraw);
    });
    syncRef.current = sync;
    return () => sync.close();
  }, [syncId]);

  const updatePanels = (v: number) => { setPanels(v); syncRef.current?.broadcast({ panels: v, sunHours, dailyDraw }); };
  const updateSun = (v: number) => { setSunHours(v); syncRef.current?.broadcast({ panels, sunHours: v, dailyDraw }); };
  const updateDraw = (v: number) => { setDailyDraw(v); syncRef.current?.broadcast({ panels, sunHours, dailyDraw: v }); };

  const panelWatts = 400;
  const generatedKwh = Number(((panels * panelWatts * sunHours * 0.82) / 1000).toFixed(1));
  const netKwh = Number((generatedKwh - dailyDraw).toFixed(1));
  const offsetPct = Math.min(180, Math.round((generatedKwh / Math.max(1, dailyDraw)) * 100));
  const batteryCap = 13.5;
  const autonomyDays = Number((batteryCap / Math.max(1, dailyDraw)).toFixed(1));
  const surplus = netKwh >= 0;

  return (
    <div style={{ padding: '1.25rem', background: 'var(--bg)', display: 'grid', gap: '1.15rem' }}>
      <div className="font-mono-arch" style={{ fontSize: '0.66rem', color: 'var(--mute)', letterSpacing: '0.06em' }}>
        DRAG ANY UNDERLINED NUMBER HORIZONTALLY (OR FOCUS + ARROW KEYS)
      </div>

      <p style={{ margin: 0, fontSize: '1.06rem', lineHeight: 1.82, color: 'var(--ink)' }}>
        Suppose a small off-grid studio installs{' '}
        <ScrubNumber value={panels} min={2} max={24} step={1} unit=" panels" onChange={updatePanels} color="var(--blue)" />{' '}
        rated at 400 W each, receiving{' '}
        <ScrubNumber value={sunHours} min={1.5} max={9} step={0.5} unit=" peak sun hrs" onChange={updateSun} color="var(--ochre)" />{' '}
        per day (at 82% system efficiency). That array yields{' '}
        <strong className="font-mono-arch" style={{ color: 'var(--blue)' }}>{generatedKwh} kWh/day</strong>. Against a studio load of{' '}
        <ScrubNumber value={dailyDraw} min={3} max={30} step={1} unit=" kWh/day" onChange={updateDraw} color="var(--red)" />, you cover{' '}
        <strong className="font-mono-arch" style={{ color: surplus ? 'var(--blue)' : 'var(--red)' }}>{offsetPct}%</strong> of daily demand—leaving a net{' '}
        <strong className="font-mono-arch" style={{ color: surplus ? 'var(--blue)' : 'var(--red)' }}>
          {surplus ? `+${netKwh} kWh surplus` : `${netKwh} kWh deficit`}
        </strong>{' '}
        and roughly <strong className="font-mono-arch">{autonomyDays} days</strong> of backup on a 13.5 kWh battery.
      </p>

      {/* Live Reactive Balance Bar */}
      <div style={{ display: 'grid', gap: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid var(--hair)' }}>
        <div className="font-mono-arch" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--mute)' }}>
          <span>GENERATION: {generatedKwh} kWh</span>
          <span>LOAD: {dailyDraw} kWh</span>
        </div>
        <div style={{ position: 'relative', height: '24px', background: 'var(--bg-elev)', border: '1px solid var(--hair-strong)', overflow: 'hidden' }}>
          <div
            style={{
              height: '100%',
              width: `${Math.min(100, (generatedKwh / 35) * 100)}%`,
              background: surplus ? 'var(--blue)' : 'var(--ochre)',
              transition: 'width 0.14s ease, background-color 0.2s ease',
            }}
          />
          <div
            title={`Daily load: ${dailyDraw} kWh`}
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${Math.min(98, (dailyDraw / 35) * 100)}%`,
              width: '3px',
              background: 'var(--red)',
              transition: 'left 0.14s ease',
            }}
          />
        </div>
        <div className="font-mono-arch" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.64rem', color: 'var(--mute)' }}>
          <span>0 kWh</span>
          <span style={{ color: 'var(--red)' }}>│ Load Marker ({dailyDraw} kWh)</span>
          <span>35 kWh</span>
        </div>
      </div>
    </div>
  );
}
