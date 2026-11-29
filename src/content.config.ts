import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    stage: z.enum(['sketch', 'study', 'monograph']).default('study'),
    epistemicStatus: z.string().optional(),
    gear: z.enum(['md', 'mdx', 'custom']).default('md'),
    tags: z.array(z.string()).default([]),
  }),
});

const slides = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/slides' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    slideCount: z.number().default(5),
  }),
});

export const collections = { blog, slides };
