import type { ReactNode } from 'react';
import { flattenTree, type Root } from 'fumadocs-core/page-tree';
import { BookOpen, Cloud, Code2, FileClock, Network, NotebookPen, Terminal, Workflow } from 'lucide-react';
import data from '../../.generated/navigation.json';
import { getApiReferenceTree } from '@/lib/openapi';
import { basePath, localPath, type Locale } from '@/lib/site';
import { SiteProvider } from './site-provider';

const sectionIcons = {
  memos_cloud: Cloud,
  open_source: Terminal,
  self_developed_model: Workflow,
  mcp_agent: Network,
  api_docs: Code2,
  usecase: NotebookPen,
  changelog: FileClock,
};

function dashboardLoginUrl(locale: Locale) {
  const env = process.env.SITE_ENV ?? process.env.NUXT_ENV_CONFIG;
  const dashboardUrl = env === 'dev' || env === 'pre'
    ? 'https://memos-dashboard-pre.openmem.net'
    : 'https://memos-dashboard.openmem.net';
  const prefix = locale === 'cn' ? '/cn' : '';
  const from = encodeURIComponent(prefix + '/quickstart/');
  return dashboardUrl + prefix + '/login/?from=' + from;
}

function docsNavigation(locale: Locale): Root {
  const navigation = data[locale] as Root;
  const homeUrl = localPath(locale).replace(/\/$/, '') || '/';
  const overview = locale === 'cn' ? '导览' : 'Overview';

  const sections = navigation.children.flatMap((section) => {
    const [first] = flattenTree([section]);
    if (!first) return [section];
    const path = first.url.replace(/^\/en(?=\/|$)/, '');
    if (path.startsWith('/usecase/blog/')) return [];
    const segment = path.split('/')[1];
    const Icon = sectionIcons[segment as keyof typeof sectionIcons] ?? BookOpen;
    return [{ ...section, icon: <Icon aria-hidden /> }];
  });

  return {
    ...navigation,
    $id: locale + '-docs',
    children: [
      { type: 'page', name: overview, url: homeUrl, icon: <BookOpen aria-hidden /> },
      ...sections,
    ],
  };
}

export async function SiteDocument({ locale, children }: { locale: Locale; children: ReactNode }) {
  const referenceTree = await getApiReferenceTree(locale);
  const tree = docsNavigation(locale);

  return (
    <html lang={locale === 'cn' ? 'zh-CN' : 'en'} suppressHydrationWarning>
      <head><meta name="color-scheme" content="light dark" /></head>
      <body>
        <SiteProvider
          locale={locale}
          tree={tree}
          referenceTree={referenceTree}
          links={[{
            type: 'button',
            on: 'nav',
            external: true,
            text: locale === 'cn' ? '控制台' : 'Dashboard',
            url: dashboardLoginUrl(locale),
          }]}
          nav={{
            title: <span className="docs-brand"><img src={basePath + '/icon.svg'} width={24} height={24} alt="" />MemOS</span>,
            url: localPath(locale),
          }}
        >
          {children}
        </SiteProvider>
      </body>
    </html>
  );
}
