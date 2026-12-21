'use client';

import { LanguageSelectText } from 'fumadocs-ui/layouts/shared/slots/language-select';
import { DocsLayout, type DocsLayoutProps } from 'fumadocs-ui/layouts/spacious';
import { RootProvider } from 'fumadocs-ui/provider/next';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import type { DocumentAnchorTranslations } from '@/lib/document-anchors';
import { basePath, hasDoc, localPath, type Locale } from '@/lib/site';
import { DocsHeaderActions, DocsLanguageToggle, DocsMobileHeader, DocsThemeToggle } from './docs-header-actions';

const SearchDialog = dynamic(() => import('./search-dialog'), { ssr: false });
const AskAiPanel = dynamic(() => import('./ask-ai-panel').then((module) => module.AskAiPanel));

let anchorTranslations: Promise<DocumentAnchorTranslations> | undefined;

async function translatedAnchor(locale: Locale, slug: string, hash: string) {
  try {
    anchorTranslations ??= fetch(basePath + '/api/document-anchors.json').then(response => {
      if (!response.ok) throw new Error('Document anchor index unavailable');
      return response.json();
    });
    const translations = await anchorTranslations;
    const destination = translations[locale]?.[decodeURIComponent(slug)]?.[decodeURIComponent(hash.slice(1))];
    return typeof destination === 'string' ? '#' + encodeURIComponent(destination) : '';
  } catch {
    anchorTranslations = undefined;
    return '';
  }
}
const slots = {
  actions: DocsHeaderActions,
  header: DocsMobileHeader,
  languageSelect: { root: DocsLanguageToggle, text: LanguageSelectText },
  themeSwitch: DocsThemeToggle,
};
const locales = [
  { locale: 'cn', name: '简体中文' },
  { locale: 'en', name: 'English' },
];
const chinese = {
  'Language': '语言',
  'Choose a language(aria-label)': '选择语言',
  'Copy Markdown(page actions)': '复制 Markdown',
  'On this page(table of contents)': '本页目录',
  'Table of Contents(inline table of contents)': '本页目录',
  'Search(search dialog)': '搜索文档',
  'Search(search trigger)': '搜索文档',
  'Open Search(search trigger)(aria-label)': '打开搜索',
  'Open Sidebar(sidebar)(aria-label)': '打开侧栏',
  'Collapse Sidebar(sidebar)(aria-label)': '收起侧栏',
  'Close Search(search dialog)(aria-label)': '关闭搜索',
  'No results found(search dialog)': '未找到结果',
  'Toggle Menu(mobile menu)(aria-label)': '切换菜单',
  'Copy Text(code block)(aria-label)': '复制代码',
  'Copy Anchor Link(heading anchor)(aria-label)': '复制章节链接',
  'Previous Page(pagination)': '上一篇',
  'Next Page(pagination)': '下一篇',
  'Authorization(operation page)': '认证',
  'Code language(operation page)': '代码语言',
  'Example Request(operation page)': '请求示例',
  'Example Response(operation page)': '响应示例',
  'Filter Properties(schema UI)': '筛选字段',
  'Header Parameters(operation page)': '请求头参数',
  'Path Parameters(operation page)': '路径参数',
  'Query Parameters(operation page)': '查询参数',
  'Request Body(operation page)': '请求体',
  'Response Body(operation page)': '响应体',
  'Response status(operation page)': '响应状态码',
  'Schema(operation page)': '结构',
};

type SiteProviderProps = Pick<DocsLayoutProps, 'nav' | 'tree' | 'links'> & {
  locale: Locale;
  referenceTree: DocsLayoutProps['tree'];
  children: ReactNode;
};

export function SiteProvider({ locale, tree, referenceTree, nav, links, children }: SiteProviderProps) {
  const [askAiOpen, setAskAiOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const path = locale === 'en' ? pathname.replace(/^\/en(?=\/|$)/, '') : pathname;
  const slug = path.replace(/^\/|\/$/g, '');
  const activeTree = slug.startsWith('api-reference/') ? referenceTree : tree;
  // Reopen the active branch on navigation, even if it was manually collapsed.
  const navigationTree = { ...activeTree, $id: activeTree.$id + ':' + slug };

  async function changeLocale(language: string) {
    if ((language !== 'cn' && language !== 'en') || language === locale) return;
    const translated = hasDoc(language, slug);
    const { href, search, hash } = window.location;
    const anchor = translated && hash ? await translatedAnchor(locale, slug, hash) : '';
    // Do not navigate away if the reader changed pages while loading the index.
    if (window.location.href !== href) return;
    router.push(localPath(language, translated ? slug : '') + search + anchor);
  }

  return (
    <RootProvider
      search={{ SearchDialog }}
      i18n={{ locale, locales, onLocaleChange: changeLocale, translations: locale === 'cn' ? chinese : undefined }}
    >
      <DocsLayout
        tree={navigationTree}
        tabs={false}
        nav={nav}
        links={links}
        slots={slots}
        aiChat={{
          open: askAiOpen,
          onOpenChange: setAskAiOpen,
          panel: <AskAiPanel locale={locale} open={askAiOpen} onClose={() => setAskAiOpen(false)} />,
        }}
      >
        {children}
      </DocsLayout>
    </RootProvider>
  );
}
