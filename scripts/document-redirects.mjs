import { createDocumentPaths, localPath } from './document-paths.mjs';

/**
 * Expand the existing document aliases into concrete public URLs. Use the same
 * locale fallback as document links, so every redirect points to a real page.
 * @param {{basePath: string, routes: Record<'cn' | 'en', string[]>, redirects: Record<string,string>, origins: {memos: string, memtensor: string}}} config
 */
export function createDocumentRedirects({ basePath, routes, redirects, origins }) {
  const { contentLink, hasDoc } = createDocumentPaths({
    basePath, routes, redirects, memosOrigin: origins.memos, memtensorOrigin: origins.memtensor,
  });
  const entries = [];
  for (const [alias, destination] of Object.entries(redirects)) {
    for (const locale of /** @type {const} */ (['cn', 'en'])) {
      if (hasDoc(locale, alias.slice(1))) continue;
      if (!hasDoc('cn', destination.slice(1)) && !hasDoc('en', destination.slice(1))) {
        throw new Error('Missing historical document redirect target: ' + destination);
      }
      const source = basePath + localPath(locale, alias.slice(1)).slice(0, -1);
      const page = contentLink(source, locale);
      const markdown = contentLink(source + '.md', locale);
      entries.push(
        [new URL(source, origins.memos).pathname, new URL(basePath + page, origins.memos).href],
        [new URL(source + '.md', origins.memos).pathname, new URL(basePath + markdown, origins.memos).href],
      );
    }
  }
  return Object.fromEntries(entries);
}

/** @param {string} basePath @param {string} memosOrigin @param {Record<string,string>} rules */
export function documentRedirectEdgeScript(basePath, memosOrigin, rules) {
  const entries = Object.entries(rules).map(([path, target]) => `    '${path}' = '${target}'`).join(',\n');
  const prefix = basePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return `document_routes = [\n${entries}\n]

if and(req_host('${new URL(memosOrigin).hostname}'), or(req_method('GET'), req_method('HEAD'))) {
    document_key = gsub_re(req_uri(), '/index[.]html$', '/')
    document_key = gsub_re(document_key, '/$', '')
    document_key = gsub_re(document_key, '^/cn${prefix}/', '${basePath}/')
    document_key = gsub_re(document_key, '^${prefix}/cn/', '${basePath}/')
    document_key = gsub_re(document_key, ' ', '%20')
    document_target = get(document_routes, document_key)
    if document_target {
        rewrite(document_target, 'redirect', 301)
    }
}
`;
}
