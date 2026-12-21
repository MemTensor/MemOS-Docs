import type { Metadata } from 'next';
import { isValidElement, type ReactNode } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  DocsBody, DocsDescription, DocsPage, DocsTitle, MarkdownCopyButton,
} from 'fumadocs-ui/layouts/spacious/page';
import snippets from '../../.generated/snippets.json';
import { basePath, contentImage, contentLink, localPath, type Locale } from '@/lib/site';
import { source } from '@/lib/source';
import { documentMetadata } from '@/lib/metadata';
import { addRequestExamples, loadOperation } from '@/lib/openapi';
import { ApiOperation } from './api-operation';
import { markdownComponents } from './markdown-components';

export type DocProps = { params: Promise<{ slug: string[] }> };

export function docParams(locale: Locale) {
  return source.getPages(locale).map((page) => ({ slug: page.slugs.map((part) => decodeURI(part)) }));
}

async function getDoc(locale: Locale, params: DocProps['params']) {
  const { slug } = await params;
  // Next.js may pass encoded slugs during static prerendering and decoded slugs at runtime.
  const page = source.getPage(slug, locale)
    ?? source.getPage(slug.map((part) => encodeURI(part).replace(/[?#]/g, encodeURIComponent)), locale);
  if (!page) notFound();
  return page;
}

function headingLabel(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(headingLabel).join('');
  return isValidElement<{ children?: ReactNode }>(node) ? headingLabel(node.props.children) : '';
}

export async function docMetadata(locale: Locale, { params }: DocProps): Promise<Metadata> {
  const { data, slugs } = await getDoc(locale, params);
  const api = data.openapi ? await loadOperation(data.apiSource ?? locale, data.openapi) : undefined;
  const apiDescription = api?.operation.description
    ?.replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const product = data.apiSource === 'opensource'
    ? (locale === 'cn' ? 'MemOS 开源 API' : 'MemOS Open-source API')
    : api ? 'MemOS Cloud API' : 'MemOS';

  return documentMetadata(locale, slugs.join('/'), {
    title: data.seoTitle ?? `${api?.operation.summary || data.title} | ${product}`,
    description: data.seoDescription ?? (apiDescription || data.description || data.desc),
    shareTitle: data.shareTitle,
    shareDescription: data.shareDescription,
    shareImage: data.shareImage,
    shareImageAlt: data.shareImageAlt,
  });
}

export async function DocPage({ locale, params }: DocProps & { locale: Locale }) {
  const { data, slugs } = await getDoc(locale, params);
  const Content = data.body;
  const slug = slugs.join('/');
  const markdownUrl = basePath + localPath(locale, slug).slice(0, -1) + '.md';
  const api = data.openapi ? await loadOperation(data.apiSource ?? locale, data.openapi) : undefined;
  const examples = snippets[locale] as Record<string, { label: string; lang: string; code: string }[]>;
  const apiExamples = api && !data.apiSource
    ? examples[api.item.path.slice(1).replaceAll('/', '_')] ?? examples[slugs.at(-1)!]
    : undefined;

  const description = data.description ?? data.desc;
  const title = <DocsTitle>{data.title}</DocsTitle>;
  const copyMarkdown = <MarkdownCopyButton markdownUrl={markdownUrl} />;

  return (
    <DocsPage toc={data.toc.map((item) => ({ ...item, title: headingLabel(item.title) }))} full={Boolean(api)}>
      {api ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title}
          {copyMarkdown}
        </div>
      ) : title}
      {description ? <DocsDescription>{description}</DocsDescription> : null}
      {!api && <div className="docs-actions">{copyMarkdown}</div>}
      <DocsBody className={api ? undefined : 'docs-intro'}>
        {data.banner ? <img src={contentImage(data.banner, locale, slug)} alt="" /> : null}
        {data.links?.length ? (
          <ul>{data.links.map((link) => <li key={link.to}><Link href={contentLink(link.to, locale, slug)} target={link.target}>{link.label}</Link></li>)}</ul>
        ) : null}
        {api ? (
          <ApiOperation
            payload={{ bundled: addRequestExamples(api, apiExamples) }}
            operations={[api.item]}
            curated={Boolean(apiExamples?.length)}
            showTitle={false}
            showDescription={!description || description !== api.operation.description}
          />
        ) : null}
        <Content components={markdownComponents(locale, slug)} />
      </DocsBody>
    </DocsPage>
  );
}
