import { useState } from 'react';

interface CodeStep {
  label: string;
  caption: string;
  lines: Array<{ id: string; text: string; added?: boolean }>;
}

const STEPS: CodeStep[] = [
  {
    label: '01 · Plain Markdown Slide',
    caption: 'Start with a standard Markdown slide separated by ---.',
    lines: [
      { id: 'l1', text: '---' },
      { id: 'l2', text: 'title: "Interactive Talks"' },
      { id: 'l3', text: '---' },
      { id: 'l4', text: '' },
      { id: 'l5', text: '## Hello World' },
      { id: 'l6', text: 'Static HTML by default.' },
    ],
  },
  {
    label: '02 · Add Auto-Animate Morph',
    caption: 'Add matching data-morph IDs to glide elements across slides.',
    lines: [
      { id: 'l1', text: '---' },
      { id: 'l2', text: 'title: "Interactive Talks"' },
      { id: 'l3', text: '---' },
      { id: 'l4', text: '' },
      { id: 'l5m', text: '<h2 data-morph="headline">Hello World</h2>', added: true },
      { id: 'l6', text: 'Static HTML by default.' },
    ],
  },
  {
    label: '03 · Mount Live MDX Island',
    caption: 'Import any React, Canvas, or Three.js widget straight into a slide.',
    lines: [
      { id: 'l1', text: '---' },
      { id: 'l2', text: 'title: "Interactive Talks"' },
      { id: 'l3', text: '---' },
      { id: 'l3b', text: "import LiveChart from '../../components/LiveChart';", added: true },
      { id: 'l4', text: '' },
      { id: 'l5m', text: '<h2 data-morph="headline">Hello World</h2>' },
      { id: 'l7', text: '<LiveChart client:visible />', added: true },
    ],
  },
];

export default function MagicMoveCode() {
  const [stepIdx, setStepIdx] = useState(0);
  const step = STEPS[stepIdx];

  return (
    <div
      className="my-1 rounded-xl border p-3.5"
      style={{ borderColor: 'var(--hair-strong)', background: 'var(--bg)' }}
    >
      <div className="font-mono-arch mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span style={{ color: 'var(--red)', fontWeight: 700 }}>MAGIC MOVE // {step.label}</span>
        <div className="flex gap-1.5">
          {STEPS.map((s, idx) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setStepIdx(idx)}
              aria-pressed={idx === stepIdx}
              className="cursor-pointer rounded-full border px-2.5 py-0.5 text-[10px] uppercase"
              style={{
                borderColor: idx === stepIdx ? 'var(--ink)' : 'var(--hair)',
                background: idx === stepIdx ? 'var(--ink)' : 'transparent',
                color: idx === stepIdx ? 'var(--bg)' : 'var(--ink-soft)',
              }}
            >
              0{idx + 1}
            </button>
          ))}
        </div>
      </div>

      <pre
        className="font-mono-arch m-0 overflow-x-auto rounded-lg border p-3 text-xs leading-relaxed"
        style={{ borderColor: 'var(--hair)', background: 'var(--bg-elev)', color: 'var(--ink)' }}
      >
        {step.lines.map((line, i) => (
          <div
            key={line.id}
            style={{
              display: 'flex',
              gap: '0.75rem',
              padding: '1px 6px',
              borderRadius: '4px',
              background: line.added ? 'rgba(196, 93, 62, 0.16)' : 'transparent',
              borderLeft: line.added ? '2px solid var(--red)' : '2px solid transparent',
              transition: 'background-color 0.35s ease, transform 0.35s ease',
            }}
          >
            <span style={{ color: 'var(--mute)', userSelect: 'none', minWidth: '1.25rem' }}>{i + 1}</span>
            <span style={{ color: line.added ? 'var(--red)' : 'var(--ink)' }}>
              {line.added ? '+ ' : '  '}
              {line.text || ' '}
            </span>
          </div>
        ))}
      </pre>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--ink-soft)' }}>
        <span>{step.caption}</span>
        <div className="font-mono-arch flex gap-1.5 text-[10px]">
          <button
            type="button"
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            disabled={stepIdx === 0}
            className="cursor-pointer rounded-full border px-2.5 py-0.5 uppercase"
            style={{ borderColor: 'var(--hair-strong)', opacity: stepIdx === 0 ? 0.4 : 1 }}
          >
            ← Prev Diff
          </button>
          <button
            type="button"
            onClick={() => setStepIdx((i) => Math.min(STEPS.length - 1, i + 1))}
            disabled={stepIdx === STEPS.length - 1}
            className="cursor-pointer rounded-full border px-2.5 py-0.5 uppercase"
            style={{
              borderColor: 'var(--blue)',
              background: 'var(--blue)',
              color: '#F6F2E7',
              opacity: stepIdx === STEPS.length - 1 ? 0.4 : 1,
            }}
          >
            Next Diff →
          </button>
        </div>
      </div>
    </div>
  );
}
