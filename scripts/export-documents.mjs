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
import { createDocumentSeo } from './document-seo.mjs';
import { createDocumentLastmod } from './document-lastmod.mjs';

const appRoot = fileURLToPath(new URL('../', import.meta.url));
const contentDir = join(appRoot, 'content');
const staticDir = join(contentDir, 'static');
const generated = join(appRoot, '.generated');
const publicDir = join(appRoot, 'public');
const json = async (path) => JSON.parse(await readFile(path, 'utf8'));
const [routes, redirects, snippets, navigation, openSource] = await Promise.all([
  json(join(generated, 'routes.json')),
  json(join(generated, 'redirects.json')),
  json(join(generated, 'snippets.json')),
  json(join(generated, 'navigation.json')),
  json(join(publicDir, 'api.json')),
]);
const { environment, origins, publishedOrigins } = siteEnvironment;
const { contentImage, hasDoc } = createDocumentPaths({
  basePath: site.basePath, routes, redirects, memosOrigin: origins.memos, memtensorOrigin: origins.memtensor,
});
const seo = createDocumentSeo({ basePath: site.basePath, publishedOrigins, hasDoc });
const documentLastmod = environment === 'prod' ? createDocumentLastmod(appRoot, snippets) : undefined;
const processor = remark().use(remarkGfm).use(remarkMdc).use(legacyMarkdown, { plain: true });
const fence = String.fromCharCode(96).repeat(3);

function plainMarkdown(raw, locale, slug, absoluteLinks = false) {
  const localizeLink = (href) => {
    const target = contentImage(href, locale, slug);
    if (!absoluteLinks) return target;
    if (target.startsWith('/') && !target.startsWith('//')) return new URL(target, origins.memos).href;
    if (target.startsWith('#') || target.startsWith('?')) {
      return new URL(target, origins.memos + site.basePath + localPath(locale, slug)).href;
    }
    return target;
  };
  function localize(node) {
    if (['link', 'image', 'definition'].includes(node.type)) {
      node.url = localizeLink(node.url);
    } else if (node.type === 'html') {
      node.value = node.value.replace(/\b(href|src)=(['"])([^'"]+)\2/g, (_, attribute, quote, url) =>
        attribute + '=' + quote + localizeLink(url) + quote);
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
    operation.description ? plainMarkdown(operation.description, locale, slug) : '',
    (lang ? 'OpenAPI 规范' : 'OpenAPI schema') + ' — [' + spec.info.title + '](' + (
      site.basePath + localPath(locale) + (data.apiSource ? 'api.json' : 'api_docs/api.json')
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
  return { text: lines.filter(Boolean).join('\n\n'), description: operation.description };
}

function indexEntry(data, description, url, locale, slug) {
  const title = data.title.replace(/[[\]]/g, '\\$&');
  const method = data.openapi ? ` \`${data.openapi}\`` : '';
  const summary = description ? plainMarkdown(description, locale, slug, true).replace(/\s+/g, ' ').trim() : '';
  return `- [${title}](${url})${method}${summary ? ': ' + summary : ''}`;
}

function renderIndex(locale, entries) {
  const remaining = new Map(entries);
  const prefix = localPath(locale);
  function renderNodes(nodes, depth) {
    const ordered = depth === 3 ? nodes : [
      ...nodes.filter(node => node.type !== 'folder'),
      ...nodes.filter(node => node.type === 'folder'),
    ];
    return ordered.flatMap(node => {
      if (node.type === 'folder') {
        const children = renderNodes(node.children, depth + 1);
        return children.length ? ['#'.repeat(Math.min(depth, 6)) + ' ' + node.name, '', ...children, ''] : [];
      }
      if (node.type !== 'page' || !node.url.startsWith(prefix)) return [];
      const slug = node.url.slice(prefix.length).replace(/\/$/, '');
      if (!remaining.has(slug)) return [];
      const entry = remaining.get(slug);
      remaining.delete(slug);
      return depth === 3 ? ['### ' + node.name, '', entry, ''] : [entry];
    });
  }
  const lines = renderNodes(navigation[locale].children, 3);
  const references = [...remaining].filter(([slug]) => slug.startsWith('api-reference/'));
  if (references.length) {
    lines.push(locale === 'cn' ? '### 开源 API 参考' : '### Open-source API reference', '', ...references.map(([, entry]) => entry), '');
    for (const [slug] of references) remaining.delete(slug);
  }
  if (remaining.size) {
    lines.push(locale === 'cn' ? '### 其他文档' : '### Other documentation', '', ...remaining.values());
  }
  return [locale === 'cn' ? '## 文档索引' : '## Documentation index', '', ...lines].join('\n').trimEnd();
}

function xmlText(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

async function save(relativePath, text) {
  const output = join(publicDir, relativePath);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, text);
}

for (const path of ['.well-known/mcp', '.well-known/mcp.json']) {
  const raw = await readFile(join(staticDir, path), 'utf8');
  await save(path, localizeSiteLinks(raw));
}
const skill = localizeSiteLinks(await readFile(join(staticDir, 'skill.md'), 'utf8'));
const docsPrefix = origins.memos + site.basePath + '/';
const englishSkill = skill.replace(/https?:\/\/[^\s"'`<>()\]]+/g, (href) => {
  if (!href.startsWith(docsPrefix)) return href;
  const url = new URL(href);
  const slug = url.pathname.slice(site.basePath.length + 1).replace(/^en\//, '').replace(/\/$/, '');
  if (!hasDoc('en', slug)) return href;
  return origins.memos + site.basePath + localPath('en', slug) + url.search + url.hash;
});
await save('skill.md', skill);
await save('en/skill.md', englishSkill);

const robots = await readFile(join(staticDir, 'robots.txt'), 'utf8');
const robotsRules = robots.replace(/^Sitemap:.*$/gm, '').trimEnd();
const sitemaps = environment === 'prod' ? ['cn', 'en'].map((locale) => (
  'Sitemap: ' + publishedOrigins.memos + site.basePath + localPath(locale) + 'sitemap.xml'
)) : [];
await save('robots.txt', [robotsRules, ...sitemaps].join('\n') + '\n');

const quickIntegration = await readFile(join(contentDir, 'llms/quick-integration.md'), 'utf8');
for (const locale of ['cn', 'en']) {
  const prefix = locale === 'en' ? 'en/' : '';
  const cloud = await json(join(publicDir, prefix, 'api_docs/api.json'));
  const index = new Map();
  const lastmods = new Map();
  const full = [];
  const header = await readFile(join(contentDir, 'llms', locale + '.md'), 'utf8');
  const indexUrl = origins.memos + site.basePath + localPath(locale) + 'llms.txt';
  const guide = locale === 'cn'
    ? `> 完整文档索引请参阅 [llms.txt](${indexUrl})。`
    : `> For the complete documentation index, see [llms.txt](${indexUrl}).`;

  for (const slug of routes[locale]) {
    const { data, body } = splitDocument(await readFile(join(generated, 'docs', locale, slug + '.md'), 'utf8'));
    if (documentLastmod) lastmods.set(slug, documentLastmod(locale, slug, data));
    const api = data.openapi ? apiDocumentation(data, slug, locale, cloud) : undefined;
    const description = data.description ?? data.desc;
    const sections = [description && plainMarkdown(description, locale, slug), api?.text, plainMarkdown(body, locale, slug)].filter(Boolean);
    const route = site.basePath + localPath(locale, slug);
    const url = new URL(route, origins.memos).href;
    const fileUrl = url.slice(0, -1) + '.md';
    await save(prefix + slug + '.md', [guide, '# ' + data.title, ...sections].join('\n\n') + '\n');
    index.set(slug, indexEntry(data, description ?? data.seoDescription ?? api?.description, fileUrl, locale, slug));
    full.push(['# ' + data.title, 'URL: ' + url, ...sections].join('\n\n') + '\n');
  }

  const snippetDir = join(contentDir, locale, 'api_docs/snippets');
  for (const file of (await readdir(snippetDir)).filter((entry) => entry.endsWith('.md'))) {
    const raw = await readFile(join(snippetDir, file), 'utf8');
    await save(prefix + 'api_docs/snippets/' + file, guide + '\n\n' + plainMarkdown(localizeSiteLinks(raw), locale, '') + '\n');
  }

  await save(prefix + 'llms.txt', [plainMarkdown(localizeSiteLinks(header), locale, '', true),
    plainMarkdown(localizeSiteLinks(quickIntegration), locale, '', true), renderIndex(locale, index)].join('\n\n') + '\n');
  await save(prefix + 'llms-full.txt', full.join('\n---\n\n'));
  if (environment === 'prod') {
    const entries = ['', ...routes[locale]].map(slug => {
      const url = xmlText(seo.canonical(locale, slug));
      const lastmod = slug ? lastmods.get(slug) : documentLastmod(locale, slug);
      const alternates = Object.entries(seo.languages(slug) ?? {}).map(([language, href]) =>
        `    <xhtml:link rel="alternate" hreflang="${language}" href="${xmlText(href)}" />`);
      return ['  <url>', `    <loc>${url}</loc>`, ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []), ...alternates, '  </url>'].join('\n');
    });
    await save(prefix + 'sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n'
      + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
      + entries.join('\n') + '\n</urlset>\n');
  }
}
