import type { Metadata } from 'next';
import { basePath, hasDoc, localPath, origins, publishedOrigin, type Locale } from './site';

export function documentMetadata(locale: Locale, slug: string, title: string, description?: string): Metadata {
  const url = (language: Locale) => publishedOrigin + basePath + localPath(language, slug);
  const canonical = url(locale);
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        ...(hasDoc('cn', slug) ? { 'zh-CN': url('cn'), 'x-default': url('cn') } : {}),
        ...(hasDoc('en', slug) ? { en: url('en') } : {}),
      },
      ...(slug ? { types: { 'text/markdown': origins.memos + basePath + localPath(locale, slug).slice(0, -1) + '.md' } } : {}),
    },
  };
}
