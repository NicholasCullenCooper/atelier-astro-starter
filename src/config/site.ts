export type SiteTheme = 'bauhaus-farm' | 'solarpunk-farm' | 'atelier-shader';
export type HeroKind = 'bauhaus-farm' | 'solarpunk-farm' | 'shader' | 'blueprint-house' | 'orrery';

export interface ThemePreset {
  id: SiteTheme;
  defaultHero: HeroKind;
  brandName: string;
  brandMark: 'triad' | 'sun' | 'square';
  pageTitle: string;
  description: string;
  gridButtonLabel: string;
  hudPrefix: string;
  hudGridLabel: string;
  skyLabels: Record<'dawn' | 'noon' | 'golden' | 'night', string>;
  sectionColors: {
    blog: string;
    slides: string;
    games: string;
  };
}

export const THEME_PRESETS: Record<SiteTheme, ThemePreset> = {
  'bauhaus-farm': {
    id: 'bauhaus-farm',
    defaultHero: 'bauhaus-farm',
    brandName: 'BROADACRE // 01',
    brandMark: 'triad',
    pageTitle: 'BROADACRE // Bauhaus × FLW Farm Atelier',
    description: 'Swiss-grid essays, slide decks, games & architectural field notes.',
    gridButtonLabel: 'Grid',
    hudPrefix: 'SHEET A-01',
    hudGridLabel: 'SWISS 12-COL MODULE',
    skyLabels: {
      noon: 'Vellum',
      dawn: 'Warm Ink',
      golden: 'Ochre',
      night: 'Blueprint',
    },
    sectionColors: {
      blog: 'var(--red)',
      slides: 'var(--blue)',
      games: 'var(--ochre)',
    },
  },
  'solarpunk-farm': {
    id: 'solarpunk-farm',
    defaultHero: 'solarpunk-farm',
    brandName: 'SUNSTEAD',
    brandMark: 'sun',
    pageTitle: 'SUNSTEAD // Solarpunk Digital Homestead',
    description: 'A sunlit digital homestead — interactive essays, slide talks, cozy games, and field notes.',
    gridButtonLabel: 'Contours',
    hudPrefix: 'TERRACE',
    hudGridLabel: '12-COL CONTOUR GRID',
    skyLabels: {
      dawn: 'Dawn ◐',
      noon: 'Noon ☀',
      golden: 'Golden ◑',
      night: 'Firefly ✦',
    },
    sectionColors: {
      blog: 'var(--blue)',
      slides: 'var(--ochre)',
      games: 'var(--red)',
    },
  },
  'atelier-shader': {
    id: 'atelier-shader',
    defaultHero: 'shader',
    brandName: 'ATELIER',
    brandMark: 'square',
    pageTitle: 'ATELIER // Interactive Essays, Slides & Games',
    description: 'Interactive essays, scrollytelling articles, slide decks, and browser toys — 100% static.',
    gridButtonLabel: 'Grid',
    hudPrefix: 'GRID',
    hudGridLabel: '12-COL EDITORIAL GRID',
    skyLabels: {
      noon: 'Paper',
      dawn: 'Warm',
      golden: 'Sepia',
      night: 'Ink',
    },
    sectionColors: {
      blog: 'var(--blue)',
      slides: 'var(--ochre)',
      games: 'var(--red)',
    },
  },
};

// ──────────────────────────────────────────────────────────────────────────────
// SINGLE BUILD-TIME SWITCH
// Change `ACTIVE_THEME` or `ACTIVE_HERO` below — or pass env vars at build time:
//   SITE_THEME=solarpunk-farm npm run dev
//   SITE_THEME=bauhaus-farm SITE_HERO=shader npm run build
// ──────────────────────────────────────────────────────────────────────────────
const DEFAULT_THEME: SiteTheme = 'bauhaus-farm';
const DEFAULT_HERO: HeroKind | 'auto' = 'auto'; // 'auto' uses the active theme's default hero

const envTheme = (import.meta.env.SITE_THEME || process.env.SITE_THEME) as SiteTheme | undefined;
const envHero = (import.meta.env.SITE_HERO || process.env.SITE_HERO) as HeroKind | undefined;

const resolvedTheme: SiteTheme = envTheme && envTheme in THEME_PRESETS ? envTheme : DEFAULT_THEME;
const preset = THEME_PRESETS[resolvedTheme];
const validHeroes: HeroKind[] = ['bauhaus-farm', 'solarpunk-farm', 'shader', 'blueprint-house', 'orrery'];
const resolvedHero: HeroKind =
  envHero && validHeroes.includes(envHero)
    ? envHero
    : DEFAULT_HERO === 'auto'
      ? preset.defaultHero
      : DEFAULT_HERO;

export const siteConfig = {
  theme: resolvedTheme,
  hero: resolvedHero,
  preset,
};
