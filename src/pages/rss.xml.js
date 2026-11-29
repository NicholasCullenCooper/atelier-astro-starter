import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { sitePath } from '../lib/site';

export async function GET(context) {
  const posts = await getCollection('blog');
  return rss({
    title: 'ATELIER // 01',
    description: 'Essays, decks, and mini-games.',
    site: context.site,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.description,
      link: sitePath('blog/' + post.id),
    })),
  });
}
