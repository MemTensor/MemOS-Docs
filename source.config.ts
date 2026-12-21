import { rehypeCodeDefaultOptions } from 'fumadocs-core/mdx-plugins';
import { pageSchema } from 'fumadocs-core/source/schema';
import { defineConfig, defineDocs } from 'fumadocs-mdx/config';
import GithubSlugger from 'github-slugger';
import rehypeRaw from 'rehype-raw';
import remarkMdc from 'remark-mdc';
import { z } from 'zod';
import { legacyMarkdown } from './scripts/legacy-markdown.mjs';

export const docs = defineDocs({
  dir: '.generated/docs',
  docs: {
    schema: pageSchema.extend({
      desc: z.string().optional(),
      seoTitle: z.string().optional(),
      seoDescription: z.string().optional(),
      shareTitle: z.string().optional(),
      shareDescription: z.string().optional(),
      shareImage: z.string().optional(),
      shareImageAlt: z.string().optional(),
      openapi: z.string().optional(),
      apiSource: z.literal('opensource').optional(),
      banner: z.string().optional(),
      links: z.array(z.object({
        label: z.string(), to: z.string(), target: z.string().optional(),
      })).optional(),
    }),
  },
});

const headingSlugs = new WeakMap<object, GithubSlugger>();

export default defineConfig({
  mdxOptions: {
    remarkImageOptions: { external: false, useImport: false },
    remarkPlugins: [remarkMdc, legacyMarkdown],
    rehypePlugins: [[rehypeRaw, {
      tagfilter: true,
      passThrough: ['mdxJsxFlowElement', 'mdxJsxTextElement', 'mdxjsEsm'],
    }]],
    rehypeCodeOptions: { ...rehypeCodeDefaultOptions, fallbackLanguage: 'text' },
    remarkHeadingOptions: {
      slug(root, heading, title) {
        let slugger = headingSlugs.get(root);
        if (!slugger) {
          slugger = new GithubSlugger();
          headingSlugs.set(root, slugger);
        }
        // Raw HTML is not part of the original heading text.
        for (const inline of heading.children) {
          if (inline.type === 'html') title = title.replace(inline.value, inline.value.replace(/<[^>]*>/g, ''));
        }
        // Match the existing published heading fragments, including numbered headings.
        return slugger.slug(title).replace(/-+/g, '-').replace(/^-|-$/g, '').replace(/^(\d)/, '_$1');
      },
    },
  },
});
