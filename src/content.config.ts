import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// One Markdown/MDX file in src/content/projects = one project.
// Files with `draft: true` are hidden from the home page, the sitemap and /projects/[slug].
const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    order: z.number().default(100),
    kind: z.string(), // "Personal" | "Professional"
    stack: z.string(), // short, shown on the card
    summary: z.string(), // one or two sentences, shown on the card
    note: z.string().optional(), // one honest line under the summary
    description: z.string(), // SEO description for the case study page
    role: z.string().optional(),
    draft: z.boolean().default(false),
    links: z
      .array(z.object({ label: z.string(), href: z.string().url() }))
      .default([]),
    only: z.string().optional(), // what makes this project different, shown highlighted
    flow: z // how it works in a few steps, drawn as a flow on the home page
      .array(z.object({ title: z.string(), text: z.string(), icon: z.string() }))
      .default([]),
    demo: z.enum(['canvas', 'video']).optional(), // what the home page shows beside the text
    screenshots: z
      .array(z.object({ src: image(), alt: z.string() }))
      .default([]),
  }),
});

export const collections = { projects };
