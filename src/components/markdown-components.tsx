import type { ComponentProps, ReactNode } from 'react';
import Link from 'next/link';
import defaultComponents from 'fumadocs-ui/mdx';
import { Callout } from 'fumadocs-ui/components/callout';
import { Card, Cards } from 'fumadocs-ui/components/card';
import { Step, Steps } from 'fumadocs-ui/components/steps';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import { contentImage, contentLink, type Locale } from '@/lib/site';
import { Mermaid } from './mermaid';

export function markdownComponents(locale: Locale, slug: string) {
  const hrefFor = (href: string) => contentLink(href, locale, slug);
  const imageFor = (src: string) => contentImage(src, locale, slug);
  return {
    ...defaultComponents, Cards, Step, Steps, Tab,
    LegacyCallout: ({ href, children, ...props }: ComponentProps<typeof Callout> & { href?: string }) =>
      <Callout {...props}>{href ? <Link href={hrefFor(href)}>{children}</Link> : children}</Callout>,
    CodeTabs: ({ labels, children }: { labels: string; children: ReactNode }) =>
      <Tabs items={JSON.parse(labels)}>{children}</Tabs>,
    DisclosureGroup: ({ children }: { children: ReactNode }) => <div className="docs-disclosures">{children}</div>,
    Disclosure: ({ label, children }: { label: string; children: ReactNode }) =>
      <details className="docs-disclosure"><summary>{label}</summary>{children}</details>,
    Badge: ({ children }: { children: ReactNode }) => <span className="docs-badge">{children}</span>,
    Mermaid: ({ chart }: { chart: string }) => <Mermaid chart={chart} label={locale === 'cn' ? '流程图' : 'Diagram'} />,
    LegacyCard: ({ href, ...props }: { href?: string; title: ReactNode; children?: ReactNode; target?: string }) =>
      <Card {...props} href={href ? hrefFor(href) : undefined} />,
    LegacyImage: ({ src, alt }: { src: string; alt: string }) => <img src={imageFor(src)} alt={alt} />,
    img: ({ src, ...props }: React.ComponentProps<'img'>) =>
      <img src={typeof src === 'string' ? imageFor(src) : src} {...props} />,
    a: ({ href, ...props }: React.ComponentProps<'a'>) => href
      ? <Link href={hrefFor(href)} {...props} />
      : <a {...props} />,
  };
}
