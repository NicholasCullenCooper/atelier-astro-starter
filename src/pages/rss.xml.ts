import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { siteConfig } from '../config/site';
import { sitePath } from '../lib/site';

export async function GET(context: APIContext) {
  const posts = (await getCollection('blog')).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
  const { preset } = siteConfig;

  return rss({
    title: preset.pageTitle,
    description: preset.description,
    site: context.site ?? 'https://username.github.io',
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.description,
      categories: [post.data.stage, ...post.data.tags],
      link: sitePath(`blog/${post.id}`),
    })),
    customData: '<language>en-us</language>',
  });
}
