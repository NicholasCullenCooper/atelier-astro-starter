import { getCollection } from 'astro:content';
import { formatDate, sitePath } from '../lib/site';
import { games } from '../data/games';

export async function GET() {
  const posts = await getCollection('blog');
  const decks = await getCollection('slides');

  const map: Record<string, { section: string; title: string; description: string; meta: string }> = {};

  for (const post of posts) {
    map[sitePath('blog/' + post.id)] = {
      section: post.data.gear === 'mdx' ? 'MDX Essay' : 'Essay',
      title: post.data.title,
      description: post.data.description,
      meta: formatDate(post.data.date),
    };
  }

  for (const deck of decks) {
    map[sitePath('slides/' + deck.id)] = {
      section: 'Presentation',
      title: deck.data.title,
      description: deck.data.description,
      meta: `${deck.data.slideCount} slides`,
    };
  }

  for (const game of games) {
    map[sitePath('games/' + game.slug)] = {
      section: 'Mini-Game',
      title: game.title,
      description: game.description,
      meta: game.genre,
    };
  }

  return new Response(JSON.stringify(map), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
