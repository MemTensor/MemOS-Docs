import sectionPairs from '../../content/document-anchor-translations.json';
import { loadOperation } from './openapi';
import { type Locale } from './site';
import { source } from './source';

export type DocumentAnchorTranslations = Record<Locale, Record<string, Record<string, string>>>;
type Doc = ReturnType<typeof source.getPages>[number];

// Aliases preserved from older documentation URLs point to current headings.
const legacyAnchors: Record<string, Record<string, string>> = {
  'memos_cloud/getting_started/cloud_and_opensource': {
    '_2-selection-guide': '_2-选择指南',
    'choose-memos-open-source': '选择memos开源方案',
  },
  'memos_cloud/getting_started/overview': { '_1-why-memos': 'memos-带给你什么' },
  'open_source/best_practice/mcp_for_cozespace_and_tools': { 'build-agent-and-test': '构建智能体并测试' },
  'open_source/home/architecture': { '_3-plaintext-memory': '_3-明文记忆' },
  'open_source/home/core_concepts': { '\ufe0fmemcube': 'memcube' },
  'openclaw/plugin_compare': { '云插件3-步完成': '云插件-1' },
};

function decoded(value: string): string {
  try { return decodeURIComponent(value); } catch { return value; }
}

async function headingIds(page: Doc, locale: Locale): Promise<Set<string>> {
  const ids = new Set(page.data.toc.filter(item => item.url.startsWith('#')).map(item => decoded(item.url.slice(1))));
  if (page.data.openapi) {
    // Fumadocs generates these section headings from the operation, outside the Markdown TOC.
    const { operation, bundled, item } = await loadOperation(page.data.apiSource ?? locale, page.data.openapi);
    if (operation.requestBody) ids.add('request-body');
    if (Object.keys(operation.responses ?? {}).length) ids.add('response-body');
    if ((operation.security ?? bundled.security)?.some(requirement => Object.keys(requirement).length)) ids.add('authorization');
    const parameters = [...(bundled.paths?.[item.path]?.parameters ?? []), ...(operation.parameters ?? [])];
    for (const parameter of parameters) {
      if ('in' in parameter) ids.add(`parameters-${parameter.in}`);
    }
  }
  return ids;
}

/** Build only links to headings that exist in both published language versions. */
export async function createDocumentAnchorTranslations(): Promise<DocumentAnchorTranslations> {
  const translations: DocumentAnchorTranslations = { cn: {}, en: {} };
  const englishPages = new Map(source.getPages('en').map(page => [decoded(page.slugs.join('/')), page]));
  const pairs: Record<string, string[][]> = sectionPairs;
  for (const chinese of source.getPages('cn')) {
    const slug = decoded(chinese.slugs.join('/'));
    const english = englishPages.get(slug);
    if (!english) continue;
    const [cnIds, enIds] = await Promise.all([headingIds(chinese, 'cn'), headingIds(english, 'en')]);
    const cnToEn = new Map<string, string>();
    const enToCn = new Map<string, string>();
    // Explicit bilingual pairs take precedence over identical IDs (as in v2).
    for (const [cn, en] of pairs[slug] ?? []) {
      if (cnIds.has(cn) && enIds.has(en)) {
        cnToEn.set(cn, en);
        enToCn.set(en, cn);
      }
    }
    for (const id of cnIds) {
      if (enIds.has(id) && !cnToEn.has(id) && !enToCn.has(id)) {
        cnToEn.set(id, id);
        enToCn.set(id, id);
      }
    }
    for (const [alias, id] of Object.entries(legacyAnchors[slug] ?? {})) {
      const destination = cnToEn.get(id);
      if (destination) cnToEn.set(alias, destination);
    }
    if (cnToEn.size) translations.cn[slug] = Object.fromEntries(cnToEn);
    if (enToCn.size) translations.en[slug] = Object.fromEntries(enToCn);
  }
  return translations;
}
