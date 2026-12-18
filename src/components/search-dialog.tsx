'use client';

import { useCallback } from 'react';
import { experimental_useSearch as useSearch } from 'fumadocs-core/search/client';
import { staticClient } from 'fumadocs-core/search/client/orama-static';
import {
  SearchDialog, SearchDialogClose, SearchDialogContent, SearchDialogHeader,
  SearchDialogIcon, SearchDialogInput, SearchDialogList, SearchDialogOverlay,
  type SharedProps,
} from 'fumadocs-ui/components/dialog/search';
import { useI18n } from 'fumadocs-ui/contexts/i18n';
import { basePath } from '@/lib/site';

export default function DocsSearchDialog(props: SharedProps) {
  const { locale } = useI18n();
  const from = basePath + (locale === 'en' ? '/en' : '') + '/api/search.json';
  const runSearch = useCallback(async (term: string) => {
    const groupBy = { properties: ['page_id'], maxResult: 2 };
    const exact = staticClient({ from, search: { exact: true, groupBy } });
    const matches = await exact.search(term);
    if (!matches.length) return staticClient({ from, search: { groupBy } }).search(term);

    const canonical = term.trim().toLowerCase();
    const start = matches.findIndex((match) => match.type === 'page' && match.content.toLowerCase() === canonical);
    if (start <= 0) return matches;
    const next = matches.findIndex((match, index) => index > start && match.type === 'page');
    const end = next < 0 ? matches.length : next;
    return [...matches.slice(start, end), ...matches.slice(0, start), ...matches.slice(end)];
  }, [from]);
  const search = useSearch(runSearch);

  return (
    <SearchDialog {...search} {...props}>
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList />
      </SearchDialogContent>
    </SearchDialog>
  );
}
