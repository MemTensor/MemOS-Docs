import type { Metadata } from 'next';
import publishedOrigins from '../../.generated/site-seo.json';
import { createDocumentSeo } from '../../scripts/document-seo.mjs';
import { basePath, contentImage, environment, hasDoc, localPath, origins, type Locale } from './site';

const seo = createDocumentSeo({ basePath, publishedOrigins, hasDoc });

export const siteMetadata: Metadata = {
  icons: { icon: basePath + '/icon.svg' },
  ...(environment === 'pre' ? { robots: { index: false, follow: true } } : {}),
};

export const websiteStructuredData = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${publishedOrigins.memos}/#website`,
  url: `${publishedOrigins.memos}/`,
  name: 'MemOS',
  publisher: { '@id': `${publishedOrigins.memtensor}/#organization` },
};

type DocumentMetadataInput = {
  title: string;
  description?: string;
  shareTitle?: string;
  shareDescription?: string;
  shareImage?: string;
  shareImageAlt?: string;
};

export function documentMetadata(locale: Locale, slug: string, data: DocumentMetadataInput): Metadata {
  const { title, description, shareTitle = title, shareDescription = description, shareImage, shareImageAlt } = data;
  const alternate = locale === 'cn' ? 'en' : 'cn';
  const image = {
    url: new URL(shareImage ? contentImage(shareImage, locale, slug) : `${basePath}/assets/share/docs-${locale}.png`, origins.memos).href,
    alt: shareImageAlt ?? (shareImage ? shareTitle : locale === 'cn' ? 'MemOS 文档' : 'MemOS Docs'),
    ...(shareImage ? {} : { width: 1200, height: 630, type: 'image/png' }),
  };
  return {
    title,
    description,
    openGraph: {
      type: 'website',
      title: shareTitle,
      description: shareDescription,
      url: new URL(basePath + localPath(locale, slug), origins.memos).href,
      siteName: 'MemOS Docs',
      locale: locale === 'cn' ? 'zh_CN' : 'en_US',
      ...(hasDoc(alternate, slug) ? { alternateLocale: alternate === 'cn' ? 'zh_CN' : 'en_US' } : {}),
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: shareTitle,
      description: shareDescription,
      images: [image],
    },
    alternates: {
      canonical: seo.canonical(locale, slug),
      ...(environment === 'prod' ? { languages: seo.languages(slug) } : {}),
      ...(slug ? { types: { 'text/markdown': origins.memos + basePath + localPath(locale, slug).slice(0, -1) + '.md' } } : {}),
    },
  };
}
