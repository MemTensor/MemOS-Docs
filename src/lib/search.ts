import { createSearchAPI } from 'fumadocs-core/search/server';
import { loadOperation } from './openapi';
import type { Locale } from './site';
import { source } from './source';

export function exportSearch(locale: Locale) {
  return createSearchAPI('advanced', {
    sort: { enabled: false },
    language: locale === 'cn' ? 'multilingual' : 'english',
    indexes: () => Promise.all(source.getPages(locale).map(async (page) => {
      const api = page.data.openapi && await loadOperation(page.data.apiSource ?? locale, page.data.openapi);
      return {
        id: page.url,
        title: page.data.title,
        url: page.url,
        description: api
          ? page.data.openapi + ' ' + (api.operation.description ?? '')
          : page.data.description ?? page.data.desc,
        structuredData: page.data.structuredData,
      };
    })),
  }).staticGET;
}
