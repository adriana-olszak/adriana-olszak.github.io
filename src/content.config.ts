import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// CONTENT_DIR lets build tests point at deterministic fixtures.
const base = process.env.CONTENT_DIR ?? './src/content';

const syndication = z
  .array(z.object({ platform: z.string(), url: z.string().url() }))
  .default([]);

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: `${base}/blog` }),
  schema: z.object({
    title: z.string().max(120),
    description: z.string().min(50).max(300),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    series: z.object({ name: z.string(), order: z.number().int().positive() }).optional(),
    draft: z.boolean().default(false),
    /** Curated on /start/: grouped by pillar, ordered by `order`. */
    featured: z.object({ pillar: z.string(), order: z.number().int().positive() }).optional(),
    /** Override only when the original lives elsewhere. */
    canonical: z.string().url().optional(),
    cover: z
      .object({
        src: z.string().optional(),
        alt: z.string().optional(),
        labels: z.array(z.string().max(24)).max(4).optional(),
        marked: z.number().int().min(0).max(3).optional(),
      })
      .optional(),
    /** Copies of this post on other platforms (POSSE). */
    syndication,
  }),
});

const glossary = defineCollection({
  loader: glob({ pattern: '**/*.md', base: `${base}/glossary` }),
  schema: z.object({
    term: z.string().max(80),
    /** Hover text: plain, one or two sentences. */
    short: z.string().max(200),
    aliases: z.array(z.string()).default([]),
    /** Slugs of related glossary entries. */
    related: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: `${base}/projects` }),
  schema: z.object({
    name: z.string().max(60),
    summary: z.string().max(200),
    status: z.enum(['idea', 'building', 'released', 'archived']),
    repo: z.string().url().optional(),
    site: z.string().url().optional(),
    tags: z.array(z.string()).default([]),
    started: z.coerce.date().optional(),
    released: z.coerce.date().optional(),
    /** Blog post ids. */
    relatedPosts: z.array(z.string()).default([]),
    order: z.number().int().optional(),
    draft: z.boolean().default(false),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: `${base}/pages` }),
  schema: z.object({
    title: z.string().max(120),
    description: z.string().min(50).max(300),
    version: z.string(),
    updated: z.coerce.date(),
    changelog: z.array(z.object({ version: z.string(), date: z.coerce.date(), note: z.string() })).default([]),
    /** Name of the blog series this page relates to (linked from the page). */
    series: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog, glossary, projects, pages };
