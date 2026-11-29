import { useState } from 'react';
import { playTick } from '../lib/tactile-audio';

type PartId = 'cantilever' | 'core' | 'glazing' | 'solar' | 'plinth';

const PARTS: Record<PartId, { label: string; color: string; note: string }> = {
  cantilever: {
    label: 'Cantilevered Roof Slab',
    color: 'var(--ochre)',
    note: 'Projects 3.2 m past the glass line to block high summer sun while welcoming low winter rays.',
  },
  core: {
    label: 'Tension Shear Core',
    color: 'var(--red)',
    note: 'Anchors the overturning moment of the overhanging roof slab directly down into bedrock.',
  },
  glazing: {
    label: 'Mullioned Curtain Wall',
    color: 'var(--blue)',
    note: 'Non-load-bearing glass skin that lets daylight reach deep into the drafting floor.',
  },
  solar: {
    label: 'Photovoltaic Louvers',
    color: '#28745B',
    note: 'Tilted 28° south to harvest midday irradiance while shading the roof membrane.',
  },
  plinth: {
    label: 'Thermal Mass Plinth',
    color: 'var(--ink)',
    note: 'Thick limestone base absorbs daytime solar gain and radiates warmth after dusk.',
  },
};

export default function ProseDiagramLink() {
  const [active, setActive] = useState<PartId | null>(null);

  const activate = (id: PartId | null) => {
    if (id && id !== active) playTick(600);
    setActive(id);
  };

  const Term = ({ id, children }: { id: PartId; children: React.ReactNode }) => {
    const isHit = active === id;
    const part = PARTS[id];
    return (
      <button
        type="button"
        onMouseEnter={() => activate(id)}
        onMouseLeave={() => activate(null)}
        onFocus={() => activate(id)}
        onBlur={() => activate(null)}
        onClick={() => activate(active === id ? null : id)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.28rem',
          padding: '0.02rem 0.42rem',
          margin: '0 0.08rem',
          border: `1.5px solid ${part.color}`,
          background: isHit ? part.color : 'var(--bg-elev)',
          color: isHit ? '#fff' : 'var(--ink)',
          fontWeight: 600,
          fontSize: '0.9em',
          verticalAlign: 'baseline',
          transition: 'all 0.15s ease',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: '7px',
            height: '7px',
            background: isHit ? '#fff' : part.color,
            display: 'inline-block',
          }}
        />
        {children}
      </button>
    );
  };

  const dim = (id: PartId) => (active && active !== id ? 0.24 : 1);

  return (
    <div style={{ padding: '1.25rem', background: 'var(--bg)', display: 'grid', gap: '1.15rem' }}>
      <p style={{ margin: 0, fontSize: '1.02rem', lineHeight: 1.82, color: 'var(--ink-soft)' }}>
        In a Prairie-inspired solar pavilion, every structural decision does double duty. The{' '}
        <Term id="core">tension shear core</Term> counterbalances the dramatic{' '}
        <Term id="cantilever">cantilevered roof slab</Term>, freeing the outer perimeter for a lightweight{' '}
        <Term id="glazing">mullioned curtain wall</Term>. Overhead, angled{' '}
        <Term id="solar">photovoltaic louvers</Term> harvest midday power while winter sunlight warms the{' '}
        <Term id="plinth">thermal mass plinth</Term> below. Hover or tap any colored term—or any part of the section diagram—to trace the load path.
      </p>

      <div style={{ border: '1px solid var(--hair-strong)', background: 'var(--bg-elev)', position: 'relative' }}>
        <svg viewBox="0 0 760 280" width="100%" style={{ display: 'block' }} aria-label="Interactive pavilion cross section">
          {/* Subtle grid */}
          {Array.from({ length: 14 }).map((_, i) => (
            <line key={i} x1={i * 58} y1="0" x2={i * 58} y2="280" stroke="var(--hair)" strokeDasharray="3 3" />
          ))}

          {/* Plinth */}
          <g
            opacity={dim('plinth')}
            style={{ cursor: 'pointer', transition: 'opacity 0.18s ease' }}
            onMouseEnter={() => activate('plinth')}
            onMouseLeave={() => activate(null)}
            onClick={() => activate(active === 'plinth' ? null : 'plinth')}
          >
            <rect x="95" y="218" width="560" height="32" fill="var(--ink)" fillOpacity="0.18" stroke="var(--ink)" strokeWidth={active === 'plinth' ? 3 : 1.5} />
            <text x="110" y="239" fill="var(--ink)" fontFamily="JetBrains Mono, monospace" fontSize="11">
              05 · THERMAL MASS PLINTH (LIMESTONE)
            </text>
          </g>

          {/* Curtain Wall Glazing */}
          <g
            opacity={dim('glazing')}
            style={{ cursor: 'pointer', transition: 'opacity 0.18s ease' }}
            onMouseEnter={() => activate('glazing')}
            onMouseLeave={() => activate(null)}
            onClick={() => activate(active === 'glazing' ? null : 'glazing')}
          >
            <rect x="260" y="114" width="285" height="104" fill="var(--blue)" fillOpacity="0.16" stroke="var(--blue)" strokeWidth={active === 'glazing' ? 3 : 1.5} />
            {[315, 375, 435, 495].map((x) => (
              <line key={x} x1={x} y1="114" x2={x} y2="218" stroke="var(--blue)" strokeWidth="1.5" />
            ))}
          </g>

          {/* Tension Shear Core */}
          <g
            opacity={dim('core')}
            style={{ cursor: 'pointer', transition: 'opacity 0.18s ease' }}
            onMouseEnter={() => activate('core')}
            onMouseLeave={() => activate(null)}
            onClick={() => activate(active === 'core' ? null : 'core')}
          >
            <rect x="175" y="72" width="76" height="146" fill="var(--red)" fillOpacity="0.86" stroke="var(--ink)" strokeWidth={active === 'core' ? 3 : 1.5} />
            <line x1="213" y1="88" x2="213" y2="206" stroke="#fff" strokeWidth="2" strokeDasharray="5 4" />
          </g>

          {/* Cantilevered Roof Slab */}
          <g
            opacity={dim('cantilever')}
            style={{ cursor: 'pointer', transition: 'opacity 0.18s ease' }}
            onMouseEnter={() => activate('cantilever')}
            onMouseLeave={() => activate(null)}
            onClick={() => activate(active === 'cantilever' ? null : 'cantilever')}
          >
            <rect x="118" y="92" width="555" height="22" fill="var(--ochre)" stroke="var(--ink)" strokeWidth={active === 'cantilever' ? 3 : 1.5} />
          </g>

          {/* Photovoltaic Solar Louvers */}
          <g
            opacity={dim('solar')}
            style={{ cursor: 'pointer', transition: 'opacity 0.18s ease' }}
            onMouseEnter={() => activate('solar')}
            onMouseLeave={() => activate(null)}
            onClick={() => activate(active === 'solar' ? null : 'solar')}
          >
            {[295, 365, 435, 505, 575].map((x) => (
              <polygon
                key={x}
                points={`${x},92 ${x + 48},64 ${x + 56},70 ${x + 8},92`}
                fill="#28745B"
                stroke="var(--ink)"
                strokeWidth={active === 'solar' ? 2.5 : 1.3}
              />
            ))}
          </g>
        </svg>

        <div
          className="font-mono-arch"
          style={{
            padding: '0.65rem 0.9rem',
            borderTop: '1px solid var(--hair)',
            background: 'var(--bg)',
            fontSize: '0.72rem',
            display: 'flex',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          {active ? (
            <>
              <strong style={{ color: PARTS[active].color }}>{PARTS[active].label.toUpperCase()}</strong>
              <span style={{ color: 'var(--ink-soft)' }}>{PARTS[active].note}</span>
            </>
          ) : (
            <span style={{ color: 'var(--mute)' }}>HOVER ANY COLORED TERM ABOVE OR ELEMENT IN THE DIAGRAM TO INSPECT</span>
          )}
        </div>
      </div>
    </div>
  );
}
