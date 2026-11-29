import { useEffect, useRef, useState } from 'react';
import { playTick } from '../lib/tactile-audio';

interface StepSpec {
  id: string;
  kicker: string;
  title: string;
  body: string;
  theta: number;
  phi: number;
  radius: number;
  explode: number;
  focus: 'all' | 'plinth' | 'core' | 'glazing' | 'cantilever' | 'solar';
}

const STEPS: StepSpec[] = [
  {
    id: 'plinth',
    kicker: 'STEP 01 // ANCHOR',
    title: 'Stepped Limestone Plinth',
    body: 'Every cantilever starts in the ground. As you scroll, the camera drops low to inspect the heavy foundation slab that acts as both structural ballast and thermal mass.',
    theta: 0.65,
    phi: 1.18,
    radius: 10.2,
    explode: 0,
    focus: 'plinth',
  },
  {
    id: 'core',
    kicker: 'STEP 02 // COUNTERWEIGHT',
    title: 'Vermilion Shear Core',
    body: 'Instead of perimeter columns, a single off-center structural spine resists the bending moment of the overhanging roof—keeping the sunlit corner completely open.',
    theta: -0.58,
    phi: 1.02,
    radius: 8.6,
    explode: 0.15,
    focus: 'core',
  },
  {
    id: 'glazing',
    kicker: 'STEP 03 // ENVELOPE',
    title: 'Mullioned Curtain Wall',
    body: 'Because the roof carries itself back to the core, the glass walls carry zero vertical load. Thin steel mullions frame uninterrupted views across the terraced meadow.',
    theta: 0.32,
    phi: 1.05,
    radius: 8.2,
    explode: 0.25,
    focus: 'glazing',
  },
  {
    id: 'explode',
    kicker: 'STEP 04 // AXONOMETRIC SECTION',
    title: 'Exploded Assembly',
    body: 'Scrolling here triggers an architectural exploded view—lifting the cantilevered roof slab and tilted solar louver array upward along vertical datum guides so every layer reads at once.',
    theta: 0.78,
    phi: 0.92,
    radius: 11.4,
    explode: 1.0,
    focus: 'cantilever',
  },
  {
    id: 'solar',
    kicker: 'STEP 05 // FULL MODEL',
    title: 'Reassembled & Interactive',
    body: 'The layers settle back into place with the photovoltaic louvers catching the sun. Drag directly on the 3D stage at any time to inspect the pavilion from any angle.',
    theta: 0.55,
    phi: 0.98,
    radius: 10.6,
    explode: 0,
    focus: 'all',
  },
];

export default function Scrolly3D() {
  const [activeIdx, setActiveIdx] = useState(0);
  const activeRef = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepRefs = useRef<Array<HTMLElement | null>>([]);

  useEffect(() => {
    activeRef.current = activeIdx;
  }, [activeIdx]);

  // IntersectionObserver for scroll-driven step transitions
  useEffect(() => {
    const nodes = stepRefs.current.filter((n): n is HTMLElement => Boolean(n));
    if (!nodes.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (!hit) return;
        const idx = Number((hit.target as HTMLElement).dataset.stepIdx || 0);
        if (idx !== activeRef.current) {
          setActiveIdx(idx);
          playTick(540 + idx * 55);
        }
      },
      { rootMargin: '-32% 0px -48% 0px', threshold: 0.05 }
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  // Three.js sticky 3D stage
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let rafId = 0;

    void (async () => {
      let THREE: typeof import('three');
      try {
        THREE = await import('three');
      } catch {
        return;
      }
      if (disposed) return;

      let renderer: import('three').WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      } catch {
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

      const syncBg = () => {
        const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg-elev').trim() || '#EAE6DC';
        scene.background = new THREE.Color(bg);
      };
      syncBg();

      const hemi = new THREE.HemisphereLight(0xffffff, 0xc8c2b6, 0.95);
      const sun = new THREE.DirectionalLight(0xfffaf0, 1.45);
      sun.position.set(10, 14, 9);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      scene.add(hemi, sun);

      const root = new THREE.Group();
      scene.add(root);

      const edgeMat = new THREE.LineBasicMaterial({ color: 0x14171c, transparent: true, opacity: 0.85 });
      const guideMat = new THREE.LineDashedMaterial({ color: 0xd63324, dashSize: 0.16, gapSize: 0.1, transparent: true, opacity: 0 });

      const makePart = (geo: import('three').BufferGeometry, hex: number, opacity = 1) => {
        const mat = new THREE.MeshStandardMaterial({
          color: hex,
          roughness: opacity < 1 ? 0.15 : 0.82,
          transparent: opacity < 1,
          opacity,
          polygonOffset: true,
          polygonOffsetFactor: 1,
        });
        const m = new THREE.Mesh(geo, mat);
        m.castShadow = opacity === 1;
        m.receiveShadow = true;
        m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 18), edgeMat));
        return m;
      };

      // 1. Plinth
      const plinthGrp = new THREE.Group();
      plinthGrp.add(makePart(new THREE.BoxGeometry(4.8, 0.42, 3.2), 0xe2ddd0));
      plinthGrp.position.y = 0.21;
      root.add(plinthGrp);

      // 2. Core
      const coreGrp = new THREE.Group();
      coreGrp.add(makePart(new THREE.BoxGeometry(0.85, 2.25, 1.15), 0xd63324));
      coreGrp.position.set(-1.35, 1.54, -0.35);
      root.add(coreGrp);

      // 3. Glazing
      const glazingGrp = new THREE.Group();
      glazingGrp.add(makePart(new THREE.BoxGeometry(3.2, 1.55, 2.25), 0x89b8e8, 0.42));
      glazingGrp.position.set(0.35, 1.2, 0);
      root.add(glazingGrp);

      // 4. Cantilevered Roof Slab
      const roofGrp = new THREE.Group();
      roofGrp.add(makePart(new THREE.BoxGeometry(5.6, 0.24, 3.5), 0xf4f2ec));
      roofGrp.position.set(0.45, 2.12, 0);
      root.add(roofGrp);

      // 5. Solar Louver Array
      const solarGrp = new THREE.Group();
      for (let i = -1.6; i <= 1.8; i += 0.85) {
        const panel = makePart(new THREE.BoxGeometry(0.68, 0.08, 2.6), 0x1648c4);
        panel.position.set(i, 0.25, 0);
        panel.rotation.z = -0.26;
        solarGrp.add(panel);
      }
      solarGrp.position.set(0.35, 2.34, 0);
      root.add(solarGrp);

      // Vertical dashed datum lines visible during explode
      for (const [gx, gz] of [[-1.7, -1.2], [2.2, 1.2]]) {
        const gGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(gx, 0.4, gz),
          new THREE.Vector3(gx, 4.4, gz),
        ]);
        const line = new THREE.Line(gGeo, guideMat);
        line.computeLineDistances();
        root.add(line);
      }

      // Free drag orbit offset
      let dragOffsetTheta = 0;
      let dragging = false;
      let lastX = 0;
      const onDown = (e: PointerEvent) => { dragging = true; lastX = e.clientX; };
      const onUp = () => { dragging = false; };
      const onMove = (e: PointerEvent) => {
        if (!dragging) return;
        dragOffsetTheta -= (e.clientX - lastX) * 0.008;
        lastX = e.clientX;
      };
      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointermove', onMove);

      const resize = () => {
        const wrap = canvas.parentElement;
        if (!wrap) return;
        const w = wrap.clientWidth || 500;
        const h = wrap.clientHeight || 420;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      window.addEventListener('resize', resize);
      window.addEventListener('sunstead:sky-change', syncBg);
      resize();

      let curTheta = STEPS[0].theta;
      let curPhi = STEPS[0].phi;
      let curRadius = STEPS[0].radius;
      let curExplode = 0;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const tick = () => {
        if (disposed) return;
        const spec = STEPS[activeRef.current] || STEPS[0];
        const ease = reduced ? 1 : 0.08;

        curTheta += (spec.theta + dragOffsetTheta - curTheta) * ease;
        curPhi += (spec.phi - curPhi) * ease;
        curRadius += (spec.radius - curRadius) * ease;
        curExplode += (spec.explode - curExplode) * ease;

        // Apply exploded vertical lifts
        glazingGrp.position.y = 1.2 + curExplode * 0.45;
        roofGrp.position.y = 2.12 + curExplode * 1.15;
        solarGrp.position.y = 2.34 + curExplode * 1.95;
        guideMat.opacity = curExplode * 0.85;

        const lookY = 1.25 + curExplode * 0.65;
        camera.position.set(
          curRadius * Math.sin(curPhi) * Math.sin(curTheta),
          lookY + curRadius * Math.cos(curPhi),
          curRadius * Math.sin(curPhi) * Math.cos(curTheta)
        );
        camera.lookAt(0, lookY, 0);

        renderer.render(scene, camera);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);

      return () => {
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('resize', resize);
        window.removeEventListener('sunstead:sky-change', syncBg);
        renderer.dispose();
      };
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
    };
  }, []);

  const current = STEPS[activeIdx];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.25fr)', gap: '1.5rem', alignItems: 'start', padding: '1rem', background: 'var(--bg)' }}>
      {/* SCROLLABLE NARRATIVE STEPS */}
      <div style={{ display: 'grid', gap: '1.25rem' }}>
        {STEPS.map((s, i) => {
          const isActive = i === activeIdx;
          return (
            <section
              key={s.id}
              ref={(el) => { stepRefs.current[i] = el; }}
              data-step-idx={i}
              onClick={() => { setActiveIdx(i); playTick(580 + i * 50); }}
              style={{
                padding: '1.1rem 1.15rem',
                border: `1.5px solid ${isActive ? 'var(--red)' : 'var(--hair)'}`,
                background: isActive ? 'var(--bg-elev)' : 'var(--bg)',
                opacity: isActive ? 1 : 0.62,
                cursor: 'pointer',
                transition: 'opacity 0.2s ease, border-color 0.2s ease',
              }}
            >
              <div className="font-mono-arch" style={{ fontSize: '0.64rem', color: isActive ? 'var(--red)' : 'var(--mute)', fontWeight: 700, letterSpacing: '0.06em' }}>
                {s.kicker}
              </div>
              <h3 className="font-display" style={{ margin: '0.3rem 0 0.45rem', fontSize: '1.15rem', color: 'var(--ink)' }}>
                {s.title}
              </h3>
              <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.58, color: 'var(--ink-soft)' }}>
                {s.body}
              </p>
            </section>
          );
        })}
      </div>

      {/* STICKY 3D CUTAWAY STAGE */}
      <div style={{ position: 'sticky', top: '5.5rem', border: '1.5px solid var(--hair-strong)', background: 'var(--bg-elev)' }}>
        <div className="font-mono-arch" style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0.75rem', borderBottom: '1px solid var(--hair)', fontSize: '0.64rem', color: 'var(--blue)', background: 'var(--bg)' }}>
          <span>{current.kicker}</span>
          <span>DRAG TO ORBIT</span>
        </div>
        <div style={{ height: '420px', position: 'relative' }}>
          <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block', cursor: 'grab' }} />
        </div>
      </div>
    </div>
  );
}
