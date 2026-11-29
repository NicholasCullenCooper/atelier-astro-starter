export const sections = ['Blog', 'Slides', 'Games', 'Reading', 'Resources', 'About'] as const;

export function sitePath(path = '') {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return base + '/' + (path ? path.replace(/^\/+|\/+$/g, '') + '/' : '');
}

export function formatDate(date: Date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}
