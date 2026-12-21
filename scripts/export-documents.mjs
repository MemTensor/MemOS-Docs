import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { remark } from 'remark';
import remarkGfm from 'remark-gfm';
import remarkMdc from 'remark-mdc';
import site from '../site.json' with { type: 'json' };
import { createDocumentPaths, localPath } from './document-paths.mjs';
import { splitDocument } from './document-source.mjs';
import { legacyMarkdown } from './legacy-markdown.mjs';
import { localizeSiteLinks, siteEnvironment } from './site-environment.mjs';

const appRoot = fileURLToPath(new URL('../', import.meta.url));
const contentDir = join(appRoot, 'content');
const staticDir = join(contentDir, 'static');
const generated = join(appRoot, '.generated');
const publicDir = join(appRoot, 'public');
const json = async (path) => JSON.parse(await readFile(path, 'utf8'));
const [routes, redirects, snippets, openSource] = await Promise.all([
  json(join(generated, 'routes.json')),
  json(join(generated, 'redirects.json')),
  json(join(generated, 'snippets.json')),
  json(join(publicDir, 'api.json')),
]);
const { origins, publishedOrigin } = siteEnvironment;
const { contentImage } = createDocumentPaths({ basePath: site.basePath, routes, redirects, memosOrigin: origins.memos });
const processor = remark().use(remarkGfm).use(remarkMdc).use(legacyMarkdown, { plain: true });
const fence = String.fromCharCode(96).repeat(3);

function plainMarkdown(raw, locale, slug) {
  function localize(node) {
    if (['link', 'image', 'definition'].includes(node.type)) {
      node.url = contentImage(node.url, locale, slug);
    } else if (node.type === 'html') {
      node.value = node.value.replace(/\b(href|src)=(['"])([^'"]+)\2/g, (_, attribute, quote, url) =>
        attribute + '=' + quote + contentImage(url, locale, slug) + quote);
    }
    node.children?.forEach(localize);
  }

  return processor().use(() => localize).processSync(raw).toString().trim();
}

function code(value, language = 'json') {
  return fence + language + '\n' + (typeof value === 'string' ? value : JSON.stringify(value, null, 2)) + '\n' + fence;
}

function apiDocumentation(data, slug, locale, cloud) {
  const [verb, path] = data.openapi.split(/\s+/, 2);
  const spec = data.apiSource === 'opensource' ? openSource : cloud;
  const pathItem = spec.paths[path];
  const operation = pathItem?.[verb.toLowerCase()];
  if (!operation) throw new Error('Unknown API operation: ' + data.openapi);
  const lang = locale === 'cn';
  const lines = [
    '**' + data.openapi + '**',
    operation.description ?? '',
    (lang ? 'OpenAPI 规范' : 'OpenAPI schema') + ' — [' + spec.info.title + '](' + (
      data.apiSource ? site.basePath + '/api.json' : site.basePath + localPath(locale) + 'api_docs/api.json'
    ) + ')',
  ];
  const parameters = [...(pathItem.parameters ?? []), ...(operation.parameters ?? [])];
  if (parameters.length) lines.push('## ' + (lang ? '参数' : 'Parameters'), code(parameters));
  if (operation.requestBody) lines.push('## ' + (lang ? '请求体' : 'Request body'), code(operation.requestBody));
  const examples = data.apiSource ? undefined : snippets[locale][path.slice(1).replaceAll('/', '_')] ?? snippets[locale][slug.split('/').at(-1)];
  if (examples?.length) {
    lines.push('## ' + (lang ? '请求示例' : 'Request examples'));
    for (const example of examples) lines.push('### ' + example.label, code(example.code, example.lang));
  }
  if (operation.responses) lines.push('## ' + (lang ? '响应' : 'Responses'), code(operation.responses));
  return lines.filter(Boolean).join('\n\n');
}

function xmlText(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function save(relativePath, text) {
  const output = join(publicDir, relativePath);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, text);
}

for (const path of ['skill.md', '.well-known/mcp', '.well-known/mcp.json']) {
  const raw = await readFile(join(staticDir, path), 'utf8');
  await save(path, localizeSiteLinks(raw));
}

const robots = await readFile(join(staticDir, 'robots.txt'), 'utf8');
const sitemaps = ['cn', 'en'].map((locale) => (
  'Sitemap: ' + publishedOrigin + site.basePath + localPath(locale) + 'sitemap.xml'
));
await save('robots.txt', robots.replace(/^Sitemap:.*$/gm, '').trimEnd() + '\n\n' + sitemaps.join('\n') + '\n');

for (const locale of ['cn', 'en']) {
  const prefix = locale === 'en' ? 'en/' : '';
  const cloud = await json(join(publicDir, prefix, 'api_docs/api.json'));
  const index = ['# MemOS Docs', ''];
  const full = [];
  const sitemap = [publishedOrigin + site.basePath + localPath(locale)];

  for (const slug of routes[locale]) {
    const { data, body } = splitDocument(await readFile(join(generated, 'docs', locale, slug + '.md'), 'utf8'));
    const text = data.openapi ? apiDocumentation(data, slug, locale, cloud) : '';
    const content = ['# ' + data.title, data.description ?? data.desc, text, plainMarkdown(body, locale, slug)]
      .filter(Boolean).join('\n\n') + '\n';
    const route = site.basePath + localPath(locale, slug);
    const url = new URL(route, origins.memos).href;
    const fileUrl = url.slice(0, -1) + '.md';
    await save(prefix + slug + '.md', content);
    index.push('- [' + data.title.replace(/\]/g, '\\]') + '](' + fileUrl + ')');
    full.push(content);
    sitemap.push(new URL(route, publishedOrigin).href);
  }

  const snippetDir = join(contentDir, locale, 'api_docs/snippets');
  for (const file of (await readdir(snippetDir)).filter((entry) => entry.endsWith('.md'))) {
    const raw = await readFile(join(snippetDir, file), 'utf8');
    await save(prefix + 'api_docs/snippets/' + file, plainMarkdown(localizeSiteLinks(raw), locale, '') + '\n');
  }

  await save(prefix + 'llms.txt', index.join('\n') + '\n');
  await save(prefix + 'llms-full.txt', full.join('\n---\n\n'));
  await save(prefix + 'sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + sitemap.map((url) => '  <url><loc>' + xmlText(url) + '</loc></url>').join('\n')
    + '\n</urlset>\n');
}
