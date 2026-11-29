import type { CollectionEntry } from 'astro:content';
import { sitePath } from './site';

export interface BacklinkItem {
  id: string;
  title: string;
  description: string;
  stage: 'sketch' | 'study' | 'monograph';
  href: string;
}

const LINK_RE = /(?:\]\(|href=["'])(?:\/[^"')\s]*?)?\/blog\/([a-z0-9-]+)\/?(?:[#?][^"')\s]*)?["')]/gi;

export function buildBlogBacklinks(posts: CollectionEntry<'blog'>[]): Map<string, BacklinkItem[]> {
  const byTarget = new Map<string, BacklinkItem[]>();
  const validIds = new Set(posts.map((p) => p.id));

  for (const post of posts) {
    const body = post.body ?? '';
    const seen = new Set<string>();
    let match: RegExpExecArray | null;
    LINK_RE.lastIndex = 0;

    while ((match = LINK_RE.exec(body)) !== null) {
      const targetId = match[1];
      if (!targetId || targetId === post.id || !validIds.has(targetId) || seen.has(targetId)) continue;
      seen.add(targetId);

      const list = byTarget.get(targetId) ?? [];
      list.push({
        id: post.id,
        title: post.data.title,
        description: post.data.description,
        stage: post.data.stage,
        href: sitePath(`blog/${post.id}`),
      });
      byTarget.set(targetId, list);
    }
  }

  return byTarget;
}
