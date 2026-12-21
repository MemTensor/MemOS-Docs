import { localPath } from './document-paths.mjs';

/**
 * @param {{basePath: string, publishedOrigins: {memos: string}, hasDoc: (locale: 'cn' | 'en', slug: string) => boolean}} config
 */
export function createDocumentSeo({ basePath, publishedOrigins, hasDoc }) {
  /** @param {'cn' | 'en'} locale @param {string} slug */
  function canonical(locale, slug) {
    return new URL(basePath + localPath(locale, slug), publishedOrigins.memos).href;
  }

  /** @param {string} slug */
  function languages(slug) {
    if (!hasDoc('cn', slug) || !hasDoc('en', slug)) return undefined;
    const chinese = canonical('cn', slug);
    return { 'zh-CN': chinese, en: canonical('en', slug), 'x-default': chinese };
  }

  return { canonical, languages };
}
