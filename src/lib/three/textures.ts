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
