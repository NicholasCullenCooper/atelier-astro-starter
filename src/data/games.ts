export interface GameEntry {
  slug: string;
  title: string;
  description: string;
  genre: string;
  controls: string;
  storageKey: string;
  scoreUnit: string;
  accent: string;
  daily?: boolean;
}

export const games: GameEntry[] = [
  {
    slug: 'sungrid',
    title: 'Sungrid',
    description: 'Balance solar panels, copper wind turbines, rainwater, and heirloom crops across a terraced 4×4 hillside.',
    genre: 'Solarpunk puzzle',
    controls: 'Click plots · Keys 1–4 · Z Undo · Daily Seed',
    storageKey: 'sunstead_sungrid_best',
    scoreUnit: 'harmony',
    accent: 'var(--blue)',
    daily: true,
  },
  {
    slug: 'cantilever',
    title: 'Cantilever',
    description: 'Drop a moving Bauhaus beam onto the plinth below. Only the overlap survives—and 3+ perfect locks widen your span.',
    genre: 'Stacking arcade',
    controls: 'Space / Click drop · P Pause · PNG Poster',
    storageKey: 'atelier_cantilever_best',
    scoreUnit: 'stories',
    accent: 'var(--red)',
  },
  {
    slug: 'lightwell',
    title: 'Lightwell',
    description: 'Route a golden sunbeam around limestone columns using 45° brass louvers to illuminate every reading nook.',
    genre: 'Daylight optics',
    controls: 'Click tile to angle · Z Undo · Daily Floorplan',
    storageKey: 'atelier_lightwell_best',
    scoreUnit: 'solved',
    accent: 'var(--ochre)',
    daily: true,
  },
];
