import { useEffect, useMemo, useRef, useState } from 'react';
import { playSnap, playTick } from '../lib/tactile-audio';

interface Preset {
  name: string;
  stiffness: number;
  damping: number;
  mass: number;
}

const PRESETS: Preset[] = [
  { name: 'Architectural Crisp', stiffness: 260, damping: 24, mass: 1.0 },
  { name: 'Bouncy Toy', stiffness: 320, damping: 10, mass: 1.0 },
  { name: 'Heavy Cantilever', stiffness: 150, damping: 18, mass: 2.2 },
  { name: 'Overdamped Glide', stiffness: 120, damping: 32, mass: 1.0 },
];

export default function InteractiveLab() {
  const [stiffness, setStiffness] = useState(260);
  const [damping, setDamping] = useState(24);
  const [mass, setMass] = useState(1.0);
  const [runKey, setRunKey] = useState(0);
  const [copied, setCopied] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Precompute spring curve y(t) from 0 -> 1 over 1.8 seconds
  const samples = useMemo(() => {
    const dt = 1 / 120;
    const total = 216;
    let x = 0;
    let v = 0;
    const out: number[] = [];
    let peak = 0;
    let settleIdx = total - 1;
    for (let i = 0; i < total; i++) {
      const fSpring = -stiffness * (x - 1);
      const fDamp = -damping * v;
      const a = (fSpring + fDamp) / mass;
      v += a * dt;
      x += v * dt;
      out.push(x);
      if (x > peak) peak = x;
      if (Math.abs(x - 1) > 0.015 || Math.abs(v) > 0.05) settleIdx = i;
    }
    const overshootPct = Math.max(0, Math.round((peak - 1) * 100));
    const settleMs = Math.round(((settleIdx + 1) / 120) * 1000);
    return { out, overshootPct, settleMs };
  }, [stiffness, damping, mass]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 520;
    const h = canvas.clientHeight || 220;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cs = getComputedStyle(document.documentElement);
    const ink = cs.getPropertyValue('--ink').trim() || '#111315';
    const mute = cs.getPropertyValue('--mute').trim() || '#676D75';
    const red = cs.getPropertyValue('--red').trim() || '#D63324';
    const blue = cs.getPropertyValue('--blue').trim() || '#1648C4';
    const ochre = cs.getPropertyValue('--ochre').trim() || '#DDA019';
    const bg = cs.getPropertyValue('--bg').trim() || '#F4F2EC';

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const elapsed = reduced ? 1.8 : Math.min(1.8, (now - start) / 1000);
      const idx = Math.min(samples.out.length - 1, Math.floor(elapsed * 120));
      const curVal = samples.out[idx];

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const padL = 24;
      const padR = 24;
      const graphW = w - padL - padR;
      const baselineY = h - 68;
      const targetY = 58;
      const rangeY = baselineY - targetY;

      // Target reference line (y = 1.0)
      ctx.strokeStyle = mute;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, targetY);
      ctx.lineTo(w - padR, targetY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Full curve preview (faint)
      ctx.strokeStyle = blue;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 2;
      ctx.beginPath();
      samples.out.forEach((val, i) => {
        const px = padL + (i / (samples.out.length - 1)) * graphW;
        const py = baselineY - val * rangeY;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Active traced curve
      ctx.strokeStyle = red;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= idx; i++) {
        const px = padL + (i / (samples.out.length - 1)) * graphW;
        const py = baselineY - samples.out[i] * rangeY;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Current tracer dot
      const dotX = padL + (idx / (samples.out.length - 1)) * graphW;
      const dotY = baselineY - curVal * rangeY;
      ctx.fillStyle = red;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Animated physical block sliding along the bottom track
      const trackY = h - 26;
      ctx.strokeStyle = mute;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, trackY);
      ctx.lineTo(w - padR, trackY);
      ctx.stroke();

      const blockX = padL + Math.max(-0.1, Math.min(1.35, curVal)) * (graphW * 0.72);
      ctx.fillStyle = ochre;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.fillRect(blockX, trackY - 11, 28, 22);
      ctx.strokeRect(blockX, trackY - 11, 28, 22);

      if (elapsed < 1.8 && !reduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [samples, runKey]);

  const codeSnippet = `animate(target, {\n  x: 240,\n  ease: createSpring({ stiffness: ${stiffness}, damping: ${damping}, mass: ${mass.toFixed(1)} })\n});`;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(codeSnippet);
      setCopied(true);
      playSnap();
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', background: 'var(--bg)' }}>
      {/* LEFT: LIVE SPRING SIMULATION & TELEMETRY */}
      <div style={{ padding: '1rem', borderRight: '1px solid var(--hair)', display: 'grid', gap: '0.75rem' }}>
        <div className="font-mono-arch" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.68rem', color: 'var(--mute)' }}>
          <span>OVERSHOOT: <strong style={{ color: 'var(--red)' }}>{samples.overshootPct}%</strong> · SETTLE: <strong style={{ color: 'var(--ink)' }}>{samples.settleMs}ms</strong></span>
          <button
            type="button"
            onClick={() => { playSnap(); setRunKey((k) => k + 1); }}
            style={{
              border: '1px solid var(--hair-strong)',
              padding: '0.2rem 0.55rem',
              fontSize: '0.65rem',
              textTransform: 'uppercase',
              background: 'var(--ink)',
              color: 'var(--bg)',
            }}
          >
            Replay ↻
          </button>
        </div>

        <canvas ref={canvasRef} style={{ width: '100%', height: '210px', display: 'block', border: '1px solid var(--hair)' }} />

        <div className="font-mono-arch" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
          {PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => {
                playSnap();
                setStiffness(p.stiffness);
                setDamping(p.damping);
                setMass(p.mass);
                setRunKey((k) => k + 1);
              }}
              style={{
                border: '1px solid var(--hair)',
                padding: '0.22rem 0.52rem',
                fontSize: '0.64rem',
                background: 'var(--bg-elev)',
                color: 'var(--ink-soft)',
              }}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* RIGHT: PARAMETER SLIDERS + LIVE CODE OUTPUT */}
      <div style={{ padding: '1rem', display: 'grid', gap: '0.85rem', alignContent: 'space-between' }}>
        <div className="font-mono-arch" style={{ display: 'grid', gap: '0.7rem', fontSize: '0.72rem' }}>
          <label style={{ display: 'grid', gap: '0.25rem' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>STIFFNESS (k)</span>
              <strong style={{ color: 'var(--blue)' }}>{stiffness}</strong>
            </span>
            <input
              type="range"
              min={60}
              max={500}
              step={10}
              value={stiffness}
              onChange={(e) => { setStiffness(Number(e.target.value)); playTick(460 + Number(e.target.value) * 0.6); }}
              style={{ accentColor: 'var(--red)' }}
            />
          </label>

          <label style={{ display: 'grid', gap: '0.25rem' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>DAMPING (c)</span>
              <strong style={{ color: 'var(--blue)' }}>{damping}</strong>
            </span>
            <input
              type="range"
              min={4}
              max={45}
              step={1}
              value={damping}
              onChange={(e) => { setDamping(Number(e.target.value)); playTick(400 + Number(e.target.value) * 8); }}
              style={{ accentColor: 'var(--red)' }}
            />
          </label>

          <label style={{ display: 'grid', gap: '0.25rem' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>MASS (m)</span>
              <strong style={{ color: 'var(--blue)' }}>{mass.toFixed(1)}</strong>
            </span>
            <input
              type="range"
              min={0.5}
              max={3.0}
              step={0.1}
              value={mass}
              onChange={(e) => { setMass(Number(e.target.value)); playTick(500 + Number(e.target.value) * 80); }}
              style={{ accentColor: 'var(--red)' }}
            />
          </label>
        </div>

        <div style={{ border: '1px solid var(--hair)', background: 'var(--bg-elev)', padding: '0.7rem 0.8rem' }}>
          <div className="font-mono-arch" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', fontSize: '0.64rem', color: 'var(--mute)' }}>
            <span>LIVE ANIME.JS V4 SPRING</span>
            <button type="button" onClick={copyCode} style={{ color: 'var(--blue)', textDecoration: 'underline', fontSize: '0.65rem' }}>
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <pre className="font-mono-arch" style={{ margin: 0, fontSize: '0.72rem', lineHeight: 1.5, overflowX: 'auto', color: 'var(--ink)' }}>
            <code>{codeSnippet}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
