import { useEffect, useRef, useState } from 'react';
import { playTick } from '../lib/tactile-audio';
import { createSlideWidgetSync } from '../lib/slide-sync';

interface CompareSliderProps {
  beforeLabel?: string;
  afterLabel?: string;
  variant?: 'grid-vs-unaligned' | 'wireframe-vs-shaded';
  syncId?: string;
}

export default function CompareSlider({
  beforeLabel = 'Unaligned Default',
  afterLabel = 'Swiss 12-Col Grid',
  variant = 'grid-vs-unaligned',
  syncId = 'compare-slider',
}: CompareSliderProps) {
  const [pct, setPct] = useState(52);
  const wrapRef = useRef<HTMLDivElement>(null);
  const lastStep = useRef(52);
  const syncRef = useRef<{ broadcast: (v: number) => void } | null>(null);

  useEffect(() => {
    const sync = createSlideWidgetSync<number>(syncId, (remotePct) => setPct(remotePct));
    syncRef.current = sync;
    return () => sync.close();
  }, [syncId]);

  const updateFromClientX = (clientX: number) => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const next = Math.max(4, Math.min(96, Math.round(((clientX - rect.left) / rect.width) * 100)));
    setPct(next);
    syncRef.current?.broadcast(next);
    if (Math.abs(next - lastStep.current) >= 4) {
      lastStep.current = next;
      playTick(520 + next * 3);
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons === 1) updateFromClientX(e.clientX);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setPct((p) => {
        const n = Math.max(4, p - 4);
        playTick(520 + n * 3);
        return n;
      });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setPct((p) => {
        const n = Math.min(96, p + 4);
        playTick(520 + n * 3);
        return n;
      });
    }
  };

  return (
    <div
      ref={wrapRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onKeyDown={onKeyDown}
      role="slider"
      tabIndex={0}
      aria-label={`Compare ${beforeLabel} and ${afterLabel}`}
      aria-valuemin={4}
      aria-valuemax={96}
      aria-valuenow={pct}
      style={{
        position: 'relative',
        height: '320px',
        userSelect: 'none',
        touchAction: 'none',
        cursor: 'ew-resize',
        background: 'var(--bg)',
        overflow: 'hidden',
      }}
    >
      {/* AFTER LAYER (RIGHT / BASE) */}
      <div style={{ position: 'absolute', inset: 0 }}>
        {variant === 'grid-vs-unaligned' ? (
          <svg viewBox="0 0 800 320" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <rect width="800" height="320" fill="var(--bg)" />
            {/* Crisp Swiss 12-column grid */}
            {Array.from({ length: 12 }).map((_, i) => (
              <rect
                key={i}
                x={32 + i * 62}
                y={0}
                width={48}
                height={320}
                fill="none"
                stroke="var(--blue)"
                strokeOpacity="0.16"
                strokeDasharray="3 3"
              />
            ))}
            <line x1="32" y1="74" x2="768" y2="74" stroke="var(--ink)" strokeWidth="2" />
            <text x="32" y="58" fill="var(--ink)" fontFamily="Space Grotesk, sans-serif" fontSize="34" fontWeight="700">
              STRUCTURAL RHYTHM
            </text>
            <rect x="32" y="96" width="234" height="170" fill="var(--bg-elev)" stroke="var(--ink)" strokeWidth="1.5" />
            <rect x="32" y="96" width="234" height="22" fill="var(--red)" />
            <text x="44" y="144" fill="var(--ink)" fontFamily="JetBrains Mono, monospace" fontSize="11">
              COL 01–04 // 33.3%
            </text>
            <rect x="280" y="96" width="488" height="170" fill="var(--bg-elev)" stroke="var(--ink)" strokeWidth="1.5" />
            <rect x="280" y="96" width="140" height="170" fill="var(--blue)" fillOpacity="0.14" />
            <text x="296" y="144" fill="var(--ink)" fontFamily="JetBrains Mono, monospace" fontSize="11">
              COL 05–12 // 66.6% ASYMMETRIC BREAKOUT
            </text>
            <circle cx="645" cy="182" r="46" fill="var(--ochre)" stroke="var(--ink)" strokeWidth="1.5" />
            <rect x="545" y="156" width="76" height="76" fill="var(--red)" fillOpacity="0.88" stroke="var(--ink)" strokeWidth="1.5" />
          </svg>
        ) : (
          <svg viewBox="0 0 800 320" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <rect width="800" height="320" fill="#0B1B2E" />
            <g stroke="#5EA3FF" strokeOpacity="0.35" strokeWidth="1">
              {Array.from({ length: 16 }).map((_, i) => (
                <line key={`v-${i}`} x1={i * 55} y1="0" x2={i * 55} y2="320" />
              ))}
              {Array.from({ length: 8 }).map((_, i) => (
                <line key={`h-${i}`} x1="0" y1={i * 45} x2="800" y2={i * 45} />
              ))}
            </g>
            <polygon points="180,230 400,115 620,230 400,285" fill="#1648C4" fillOpacity="0.35" stroke="#E8F4FF" strokeWidth="1.8" />
            <polygon points="260,165 400,90 540,165 400,210" fill="#1B4D89" fillOpacity="0.55" stroke="#F5C242" strokeWidth="1.8" />
            <line x1="400" y1="90" x2="400" y2="285" stroke="#F05242" strokeDasharray="5 4" strokeWidth="1.5" />
          </svg>
        )}
      </div>

      {/* BEFORE LAYER (LEFT / CLIPPED) */}
      <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 ${100 - pct}% 0 0)` }}>
        {variant === 'grid-vs-unaligned' ? (
          <svg viewBox="0 0 800 320" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <rect width="800" height="320" fill="var(--bg-elev)" />
            <text x="58" y="64" fill="var(--mute)" fontFamily="Inter, sans-serif" fontSize="26" fontWeight="600">
              Unaligned Default Card
            </text>
            <rect x="64" y="102" width="190" height="142" rx="14" fill="var(--bg)" stroke="var(--hair)" />
            <rect x="292" y="88" width="210" height="168" rx="14" fill="var(--bg)" stroke="var(--hair)" />
            <rect x="530" y="118" width="175" height="120" rx="14" fill="var(--bg)" stroke="var(--hair)" />
            <text x="80" y="150" fill="var(--mute)" fontFamily="Inter, sans-serif" fontSize="13">
              Arbitrary margins
            </text>
            <text x="310" y="150" fill="var(--mute)" fontFamily="Inter, sans-serif" fontSize="13">
              Drifting baselines
            </text>
          </svg>
        ) : (
          <svg viewBox="0 0 800 320" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <rect width="800" height="320" fill="var(--bg-elev)" />
            <polygon points="180,230 400,115 620,230 400,285" fill="#E2DDD0" stroke="var(--ink)" strokeWidth="1.8" />
            <polygon points="260,165 400,90 540,165 400,210" fill="#D63324" stroke="var(--ink)" strokeWidth="1.8" />
          </svg>
        )}
      </div>

      {/* LABELS */}
      <span
        className="font-mono-arch"
        style={{
          position: 'absolute',
          top: '12px',
          left: '12px',
          padding: '4px 8px',
          fontSize: '0.66rem',
          background: 'var(--bg)',
          border: '1px solid var(--hair-strong)',
          color: 'var(--ink)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
        }}
      >
        {beforeLabel}
      </span>
      <span
        className="font-mono-arch"
        style={{
          position: 'absolute',
          top: '12px',
          right: '12px',
          padding: '4px 8px',
          fontSize: '0.66rem',
          background: 'var(--ink)',
          color: 'var(--bg)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
        }}
      >
        {afterLabel}
      </span>

      {/* DRAGGABLE DIVIDER LINE & HANDLE */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: `${pct}%`,
          width: '2px',
          background: 'var(--red)',
          transform: 'translateX(-1px)',
          pointerEvents: 'none',
        }}
      >
        <div
          className="font-mono-arch"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            background: 'var(--red)',
            color: '#fff',
            padding: '6px 9px',
            fontSize: '0.68rem',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 14px rgba(0,0,0,0.22)',
          }}
        >
          ◀ {pct}% ▶
        </div>
      </div>
    </div>
  );
}
