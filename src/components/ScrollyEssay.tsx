import { useEffect, useRef, useState } from 'react';

interface Step {
  code: string;
  heading: string;
  copy: string;
  metric: string;
  bars: number[];
  highlight: number;
}

const STEPS: Step[] = [
  {
    code: 'STEP 01 // STATIC BASELINE',
    heading: 'Plain HTML ships in milliseconds',
    copy: 'Every paragraph of a scrollytelling essay starts as semantic, zero-JS HTML. Readers on slow networks or screen readers still get the entire story immediately.',
    metric: '0 KB BASELINE JS',
    bars: [95, 18, 12, 10],
    highlight: 0,
  },
  {
    code: 'STEP 02 // INTERSECTION OBSERVER',
    heading: 'Watch steps cross the viewport—never spam scroll events',
    copy: 'Inspired by The Pudding’s Scrollama pattern, a single IntersectionObserver triggers only when a narrative card crosses the middle band of the screen.',
    metric: '60 FPS ZERO-JANK',
    bars: [42, 92, 28, 18],
    highlight: 1,
  },
  {
    code: 'STEP 03 // STICKY VISUAL STAGE',
    heading: 'Pin the graphic while prose flows beside it',
    copy: 'CSS position: sticky locks the diagram in place as you read. Instead of forcing readers to scroll back up to check a figure, the figure morphs to match the sentence in front of them.',
    metric: '1 STICKY CANVAS',
    bars: [30, 54, 96, 36],
    highlight: 2,
  },
  {
    code: 'STEP 04 // STATE INTERPOLATION',
    heading: 'One state index drives SVG, Canvas, or WebGL',
    copy: 'Changing activeStep smoothly interpolates bar heights, camera coordinates, or shader uniforms—keeping the narrative and visual permanently synchronized.',
    metric: '4 LIVE CHANNELS',
    bars: [76, 84, 90, 98],
    highlight: 3,
  },
];

const LABELS = ['HTML', 'OBSERVER', 'STICKY', 'INTERP'];

export default function ScrollyEssay() {
  const [active, setActive] = useState(0);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const els = stepRefs.current.filter((el): el is HTMLDivElement => Boolean(el));
    if (!els.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const idx = Number((entry.target as HTMLElement).dataset.stepIndex);
          if (!Number.isNaN(idx)) setActive(idx);
        });
      },
      { rootMargin: '-32% 0px -48% 0px', threshold: 0.1 }
    );

    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const current = STEPS[active] || STEPS[0];

  return (
    <section className="my-10 grid gap-8 md:grid-cols-12 md:items-start" aria-label="Interactive scrollytelling demonstration">
      {/* Scrolling Narrative Steps */}
      <div className="flex flex-col gap-6 md:col-span-5">
        {STEPS.map((step, i) => {
          const isCurrent = i === active;
          return (
            <div
              key={step.code}
              ref={(el) => { stepRefs.current[i] = el; }}
              data-step-index={i}
              onClick={() => setActive(i)}
              className="cursor-pointer rounded-2xl border p-5 transition-all"
              style={{
                borderColor: isCurrent ? 'var(--red)' : 'var(--hair)',
                background: isCurrent ? 'var(--bg-elev)' : 'var(--bg)',
                opacity: isCurrent ? 1 : 0.62,
                minHeight: '14rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              <div className="font-mono-arch text-[11px] font-semibold" style={{ color: isCurrent ? 'var(--red)' : 'var(--mute)' }}>
                {step.code}
              </div>
              <h3 className="font-display mt-2 mb-2 text-xl font-bold leading-snug" style={{ color: 'var(--ink)' }}>
                {step.heading}
              </h3>
              <p className="m-0 text-sm leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
                {step.copy}
              </p>
            </div>
          );
        })}
      </div>

      {/* Sticky Visual Stage */}
      <div className="md:col-span-7" style={{ position: 'sticky', top: '5.5rem', alignSelf: 'start' }}>
        <div
          className="rounded-2xl border p-6"
          style={{ borderColor: 'var(--hair-strong)', background: 'var(--bg-elev)' }}
        >
          <div className="font-mono-arch mb-4 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span style={{ color: 'var(--blue)', fontWeight: 700 }}>{current.code}</span>
            <span style={{ color: 'var(--red)', fontWeight: 700 }}>{current.metric}</span>
          </div>

          <svg viewBox="0 0 520 270" className="block w-full rounded-xl border" style={{ borderColor: 'var(--hair)', background: 'var(--bg)' }}>
            {/* Reference horizontal gridlines */}
            {[50, 100, 150, 200].map((y) => (
              <line key={y} x1={28} y1={y} x2={492} y2={y} stroke="currentColor" strokeDasharray="3 4" opacity={0.16} />
            ))}
            <line x1={28} y1={226} x2={492} y2={226} stroke="currentColor" strokeWidth={1.5} opacity={0.6} />

            {/* Animated Bars */}
            {current.bars.map((val, idx) => {
              const barH = (val / 100) * 172;
              const x = 58 + idx * 108;
              const y = 226 - barH;
              const isHi = idx === current.highlight;
              return (
                <g key={LABELS[idx]}>
                  <rect
                    x={x}
                    y={y}
                    width={64}
                    height={barH}
                    rx={6}
                    fill={isHi ? 'var(--red)' : 'var(--blue)'}
                    opacity={isHi ? 0.95 : 0.42}
                    style={{ transition: 'all 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }}
                  />
                  <text
                    x={x + 32}
                    y={y - 10}
                    textAnchor="middle"
                    fill="currentColor"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize={12}
                    fontWeight={isHi ? 700 : 500}
                  >
                    {val}%
                  </text>
                  <text
                    x={x + 32}
                    y={248}
                    textAnchor="middle"
                    fill="var(--mute)"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize={11}
                  >
                    {LABELS[idx]}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {STEPS.map((s, idx) => (
                <button
                  key={s.code}
                  type="button"
                  onClick={() => setActive(idx)}
                  aria-label={`Jump to step ${idx + 1}`}
                  aria-pressed={idx === active}
                  className="font-mono-arch cursor-pointer rounded-full border px-2.5 py-1 text-[10px]"
                  style={{
                    borderColor: idx === active ? 'var(--ink)' : 'var(--hair)',
                    background: idx === active ? 'var(--ink)' : 'var(--bg)',
                    color: idx === active ? 'var(--bg)' : 'var(--ink-soft)',
                  }}
                >
                  0{idx + 1}
                </button>
              ))}
            </div>
            <span className="font-mono-arch text-[10px]" style={{ color: 'var(--mute)' }}>
              SCROLL OR CLICK STEPS
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
