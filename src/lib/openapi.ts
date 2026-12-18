import { resolve } from 'node:path';
import { loader } from 'fumadocs-core/source';
import type { OperationItem } from 'fumadocs-openapi';
import { createOpenAPI } from 'fumadocs-openapi/server';
import { apiReferenceSlug } from '../../scripts/document-paths.mjs';
import { localPath, type Locale } from './site';

const openapi = createOpenAPI({
  input: {
    cn: resolve('content/cn/api_docs/api.json'),
    en: resolve('content/en/api_docs/api.json'),
  },
});

const referenceApi = createOpenAPI({
  input: { opensource: resolve('content/api.json') },
});

let referenceSource: ReturnType<typeof referenceApi.staticSource> | undefined;

export async function getApiReferenceTree(locale: Locale) {
  referenceSource ??= referenceApi.staticSource({
    per: 'operation',
    meta: true,
    name: ({ info }) => apiReferenceSlug(info.title),
  });
  const source = loader(await referenceSource, {
    baseUrl: localPath(locale, 'api-reference'),
    url: (slugs) => localPath(locale, ['api-reference', ...slugs].join('/')),
    plugins: [referenceApi.loaderPlugin()],
  });
  return { ...source.getPageTree(), $id: locale + '-api-reference' };
}

export async function loadOperation(source: 'cn' | 'en' | 'opensource', reference: string) {
  const [verb, path] = reference.trim().split(/\s+/, 2);
  const method = verb.toLowerCase() as OperationItem['method'];
  const { bundled } = await (source === 'opensource' ? referenceApi : openapi).getSchema(source);
  const operation = bundled.paths?.[path]?.[method];
  if (!operation) throw new Error('Unknown API operation in ' + source + ': ' + reference);
  return { bundled, operation, item: { method, path } };
}

type RequestExample = { label: string; lang: string; code: string };

export function addRequestExamples(
  { bundled, operation, item: { path, method } }: Awaited<ReturnType<typeof loadOperation>>,
  examples?: RequestExample[],
) {
  if (!examples?.length) return bundled;

  return {
    ...bundled,
    paths: {
      ...bundled.paths,
      [path]: {
        ...bundled.paths?.[path],
        [method]: {
          ...operation,
          'x-codeSamples': examples.map(({ label, lang, code }, index) => ({
            id: 'memos-' + index,
            label,
            lang,
            source: code,
          })),
        },
      },
    },
  };
}
