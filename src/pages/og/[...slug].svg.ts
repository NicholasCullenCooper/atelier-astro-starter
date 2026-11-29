import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { siteConfig } from '../../config/site';
import { formatDate } from '../../lib/site';

export async function getStaticPaths() {
  const posts = await getCollection('blog');
  return posts.map((post) => ({
    params: { slug: post.id },
    props: { post },
  }));
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (next.length > maxChars && cur) {
      lines.push(cur);
      cur = word;
      if (lines.length === maxLines - 1) break;
    } else {
      cur = next;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

const PALETTES = {
  'bauhaus-farm': { bg: '#F4F2EC', elev: '#EAE6DC', ink: '#111315', mute: '#676D75', red: '#D63324', blue: '#1648C4', ochre: '#DDA019' },
  'solarpunk-farm': { bg: '#F6F2E7', elev: '#ECE5D4', ink: '#17281F', mute: '#64756A', red: '#C45D3E', blue: '#28745B', ochre: '#D18E1F' },
  'atelier-shader': { bg: '#F7F7F5', elev: '#EDEDEA', ink: '#121212', mute: '#71716D', red: '#D93829', blue: '#1D4ED8', ochre: '#C98A17' },
};

export const GET: APIRoute = ({ props }) => {
  const { post } = props as { post: Awaited<ReturnType<typeof getCollection<'blog'>>>[number] };
  const p = PALETTES[siteConfig.theme] ?? PALETTES['bauhaus-farm'];
  const { preset } = siteConfig;

  const titleLines = wrapLines(post.data.title, 26, 3);
  const descLines = wrapLines(post.data.description, 68, 2);
  const stageLabel = post.data.stage.toUpperCase();
  const dateLabel = formatDate(post.data.updatedDate ?? post.data.date).toUpperCase();
  const tagsLabel = post.data.tags.slice(0, 4).map((t) => `#${t}`).join('  ');

  const gridLines = Array.from({ length: 12 })
    .map((_, i) => `<line x1="${60 + i * 98}" y1="0" x2="${60 + i * 98}" y2="630" stroke="${p.blue}" stroke-opacity="0.12" stroke-dasharray="4 4" />`)
    .join('');

  const titleSvg = titleLines
    .map((line, i) => `<text x="64" y="${238 + i * 68}" fill="${p.ink}" font-family="'Space Grotesk', 'Helvetica Neue', Arial, sans-serif" font-size="60" font-weight="700" letter-spacing="-2">${escapeXml(line)}</text>`)
    .join('');

  const descY = 238 + titleLines.length * 68 + 18;
  const descSvg = descLines
    .map((line, i) => `<text x="64" y="${descY + i * 32}" fill="${p.mute}" font-family="'Inter', 'Helvetica Neue', Arial, sans-serif" font-size="23">${escapeXml(line)}</text>`)
    .join('');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${p.bg}" />
  ${gridLines}

  <!-- Swiss Architectural Outer Frame -->
  <rect x="28" y="28" width="1144" height="574" fill="none" stroke="${p.ink}" stroke-width="2.5" />
  <line x1="28" y1="112" x2="1172" y2="112" stroke="${p.ink}" stroke-width="2" />
  <line x1="28" y1="528" x2="1172" y2="528" stroke="${p.ink}" stroke-width="2" />

  <!-- Top Header Strip -->
  <rect x="64" y="60" width="16" height="16" fill="${p.red}" />
  <circle cx="96" cy="68" r="8" fill="${p.blue}" />
  <polygon points="114,76 123,60 132,76" fill="${p.ochre}" />
  <text x="150" y="75" fill="${p.ink}" font-family="'JetBrains Mono', monospace" font-size="20" font-weight="700" letter-spacing="2">${escapeXml(preset.brandName)}</text>

  <!-- Stage Badge -->
  <rect x="936" y="52" width="196" height="36" fill="${p.ink}" />
  <text x="1034" y="76" text-anchor="middle" fill="${p.bg}" font-family="'JetBrains Mono', monospace" font-size="16" font-weight="700" letter-spacing="1.5">STAGE // ${escapeXml(stageLabel)}</text>

  <!-- Accent Structural Bar -->
  <rect x="28" y="112" width="14" height="416" fill="${p.red}" />

  <!-- Kicker + Title + Description -->
  <text x="64" y="162" fill="${p.blue}" font-family="'JetBrains Mono', monospace" font-size="17" font-weight="700" letter-spacing="2">01 // ESSAY · ${escapeXml(post.data.gear.toUpperCase())}</text>
  ${titleSvg}
  ${descSvg}

  <!-- Bottom Spec Strip -->
  <text x="64" y="572" fill="${p.ink}" font-family="'JetBrains Mono', monospace" font-size="18" font-weight="600">${escapeXml(dateLabel)}</text>
  <text x="1136" y="572" text-anchor="end" fill="${p.blue}" font-family="'JetBrains Mono', monospace" font-size="18">${escapeXml(tagsLabel)}</text>
</svg>`;

  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
