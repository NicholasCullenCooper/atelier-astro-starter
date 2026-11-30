import type * as ThreeNS from 'three';

type THREE = typeof ThreeNS;

function buildCanvasTexture(
  THREE: THREE,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

export function makeSolarTexture(THREE: THREE, repeatX = 2, repeatY = 2) {
  return buildCanvasTexture(
    THREE,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#102b5c';
      ctx.fillRect(0, 0, w, h);
      const cols = 4;
      const rows = 8;
      const cw = w / cols;
      const ch = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const g = ctx.createLinearGradient(c * cw, r * ch, (c + 1) * cw, (r + 1) * ch);
          g.addColorStop(0, '#1a49a6');
          g.addColorStop(1, '#123375');
          ctx.fillStyle = g;
          ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
          ctx.fillStyle = 'rgba(221, 160, 25, 0.42)';
          ctx.fillRect(c * cw + cw * 0.33, r * ch + 2, 1.2, ch - 4);
          ctx.fillRect(c * cw + cw * 0.66, r * ch + 2, 1.2, ch - 4);
        }
      }
      ctx.strokeStyle = '#dda019';
      ctx.lineWidth = 2.5;
      for (let c = 0; c <= cols; c++) {
        ctx.beginPath();
        ctx.moveTo(c * cw, 0);
        ctx.lineTo(c * cw, h);
        ctx.stroke();
      }
    },
    repeatX,
    repeatY
  );
}

export function makeLimestoneTexture(THREE: THREE, repeatX = 2, repeatY = 2) {
  return buildCanvasTexture(
    THREE,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#e7e2d6';
      ctx.fillRect(0, 0, w, h);
      const rows = 8;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * 32;
        for (let x = -32; x < w + 32; x += 64) {
          const v = 224 + ((r * 13 + x * 5) % 16) - 8;
          ctx.fillStyle = `rgb(${v + 4}, ${v}, ${v - 10})`;
          ctx.fillRect(x + offset + 1, r * rh + 1, 62, rh - 2);
        }
      }
      // Subtle paper/travertine micro-grain
      ctx.fillStyle = 'rgba(17, 19, 21, 0.035)';
      for (let i = 0; i < 420; i++) {
        const px = (i * 73) % w;
        const py = (i * 137) % h;
        ctx.fillRect(px, py, 2, 1);
      }
    },
    repeatX,
    repeatY
  );
}

export function makeTimberTexture(THREE: THREE, repeatX = 2, repeatY = 2) {
  return buildCanvasTexture(
    THREE,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#d7b57c';
      ctx.fillRect(0, 0, w, h);
      const planks = 8;
      const ph = h / planks;
      for (let i = 0; i < planks; i++) {
        const v = 205 + ((i * 17) % 18) - 9;
        ctx.fillStyle = `rgb(${v + 16}, ${v - 14}, ${v - 62})`;
        ctx.fillRect(0, i * ph, w, ph - 1.5);
        ctx.fillStyle = 'rgba(72, 46, 20, 0.25)';
        ctx.fillRect(0, (i + 1) * ph - 1.5, w, 1.5);
      }
    },
    repeatX,
    repeatY
  );
}

export function makeGlassGridTexture(THREE: THREE, repeatX = 3, repeatY = 2) {
  return buildCanvasTexture(
    THREE,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#dcecf7';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(22, 72, 196, 0.28)';
      ctx.lineWidth = 3;
      for (let x = 0; x <= w; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y <= h; y += 64) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    },
    repeatX,
    repeatY
  );
}

export function makeGlowSpriteTexture(THREE: THREE) {
  return buildCanvasTexture(THREE, 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255, 250, 224, 1)');
    g.addColorStop(0.32, 'rgba(255, 220, 140, 0.65)');
    g.addColorStop(1, 'rgba(255, 200, 110, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

export function makeBrassTexture(THREE: THREE, repeatX = 2, repeatY = 2) {
  return buildCanvasTexture(
    THREE,
    256,
    256,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#cfa048');
      grad.addColorStop(0.5, '#b8842c');
      grad.addColorStop(1, '#9c6b1f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // Fine brushed lathe lines
      for (let y = 0; y < h; y += 2) {
        const a = 0.04 + ((y * 17) % 10) * 0.008;
        ctx.fillStyle = y % 4 === 0 ? `rgba(255, 240, 195, ${a})` : `rgba(55, 34, 8, ${a})`;
        ctx.fillRect(0, y, w, 1);
      }
      // Subtle riveted plate seam
      ctx.strokeStyle = 'rgba(54, 34, 10, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = 'rgba(255, 234, 178, 0.55)';
      for (const [rx, ry] of [[16, 16], [w - 16, 16], [16, h - 16], [w - 16, h - 16]]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    repeatX,
    repeatY
  );
}

export function makeConcreteTexture(THREE: THREE, repeatX = 2, repeatY = 2) {
  return buildCanvasTexture(
    THREE,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#c8c4bc';
      ctx.fillRect(0, 0, w, h);
      // Board-formed Béton Brut horizontal timber shuttering bands
      const boards = 8;
      const bh = h / boards;
      for (let i = 0; i < boards; i++) {
        const v = 188 + ((i * 19) % 18) - 9;
        ctx.fillStyle = `rgb(${v + 2}, ${v}, ${v - 4})`;
        ctx.fillRect(0, i * bh, w, bh - 1.5);
        ctx.fillStyle = 'rgba(28, 28, 26, 0.22)';
        ctx.fillRect(0, (i + 1) * bh - 1.5, w, 1.5);
      }
      // Aggregate speckle
      ctx.fillStyle = 'rgba(24, 24, 22, 0.05)';
      for (let i = 0; i < 600; i++) {
        ctx.fillRect((i * 89) % w, (i * 151) % h, 2, 2);
      }
      // Architectural tie-rod cone holes
      ctx.fillStyle = 'rgba(30, 30, 28, 0.42)';
      for (const ry of [bh * 1.5, bh * 5.5]) {
        for (const rx of [w * 0.25, w * 0.75]) {
          ctx.beginPath();
          ctx.arc(rx, ry, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    repeatX,
    repeatY
  );
}

export function makeHalftonePlateTexture(THREE: THREE, repeatX = 1, repeatY = 1) {
  return buildCanvasTexture(
    THREE,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#f2ede2';
      ctx.fillRect(0, 0, w, h);
      // Swiss halftone dot matrix gradient
      ctx.fillStyle = '#141413';
      const step = 12;
      for (let y = 18; y < h - 18; y += step) {
        for (let x = 18; x < w - 18; x += step) {
          const r = 1.2 + (x / w) * 3.1;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Vermilion registration bar + crop marks
      ctx.fillStyle = '#d63324';
      ctx.fillRect(16, 16, w - 32, 10);
      ctx.strokeStyle = '#1648c4';
      ctx.lineWidth = 2;
      ctx.strokeRect(10, 10, w - 20, h - 20);
    },
    repeatX,
    repeatY
  );
}
