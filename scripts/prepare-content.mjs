import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dump, load } from 'js-yaml';
import { remark } from 'remark';
import { splitDocument } from './document-source.mjs';
import { apiReferenceSlug } from './document-paths.mjs';
import { blogRedirectEdgeScript, createBlogRedirects } from './blog-redirects.mjs';
import { createDocumentRedirects, documentRedirectEdgeScript } from './document-redirects.mjs';
import { localizeSiteLinks, siteEnvironment } from './site-environment.mjs';
import site from '../site.json' with { type: 'json' };
import cnCopy from '../src/messages/cn.json' with { type: 'json' };
import enCopy from '../src/messages/en.json' with { type: 'json' };

const appRoot = fileURLToPath(new URL('../', import.meta.url));
const contentDir = join(appRoot, 'content');
const generated = join(appRoot, '.generated');
const publicDir = join(appRoot, 'public');
const locales = { cn: { prefix: '', copy: cnCopy }, en: { prefix: '/en', copy: enCopy } };
const specs = { opensource: join(contentDir, 'api.json') };
const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));
const readYaml = async (file) => load(await readFile(file, 'utf8'));
const sections = ['New Features', 'Improvements', 'Bug Fixes'];
const releaseTabs = ['Highlight', 'Plugin', 'Open Source'];
const methods = new Set(['get', 'post', 'put', 'delete', 'patch', 'head', 'options', 'trace']);
const sourceByLocale = {};
const navigation = {};
const snippetData = {};
const redirects = {
  '/api': '/api_docs/start/overview',
  '/best-practices': '/open_source/best_practice/memory_structure_design',
  '/faq': '/memos_cloud/support/faq',
  '/getting_started/rest_api_server': '/open_source/getting_started/rest_api_server',
  '/open_source/open_source_api/core/get_memory_list': '/open_source/open_source_api/core/get_memory',
};

function markdown(data, body = '') {
  return '---\n' + dump(data, { lineWidth: -1 }) + '---\n\n' + body;
}

function apiPages(spec) {
  return Object.entries(spec.paths).flatMap(([path, operations]) =>
    Object.entries(operations).flatMap(([method, endpoint]) => {
      if (!methods.has(method) || !endpoint.summary) return [];
      const slug = 'api-reference/' + apiReferenceSlug(endpoint.summary);
      return [{ slug, title: endpoint.summary, openapi: method.toUpperCase() + ' ' + path }];
    }),
  );
}

function makeNavigation(entries, prefix, routes, unpublished) {
  return entries.flatMap((entry) => {
    const [label, value] = Object.entries(entry)[0];
    const name = label.replace(/^\([^)]*\)\s*/, '');
    if (Array.isArray(value)) {
      const children = makeNavigation(value, prefix, routes, unpublished);
      return children.length ? [{ type: 'folder', name, children }] : [];
    }
    if (/^https?:\/\//.test(value)) return { type: 'page', name, url: localizeSiteLinks(value), external: true };
    const slug = value.replace(/^\//, '').replace(/\.md$/, '');
    if (unpublished.has(slug)) return [];
    if (!routes.has(slug)) throw new Error('Navigation link does not exist: ' + prefix + '/' + slug);
    // Fumadocs matches ancestor folders using page-tree URLs without a trailing slash.
    return { type: 'page', name, url: prefix + '/' + slug };
  });
}

function releaseNotes(versions, copy) {
  return [...versions].sort((a, b) => String(b.date).localeCompare(String(a.date))).map((version) => {
    const lines = ['### ' + version.name, '', String(version.date), ''];
    if (version.description) lines.push(version.description, '');
    const groups = version.products ? Object.entries(version.products) : [['', version.changedInfo]];
    for (const [product, changes] of groups) {
      if (product) lines.push('#### ' + (copy.productLines[product] ?? product), '');
      for (const category of sections) {
        const entries = changes?.[category];
        if (!entries?.length) continue;
        lines.push('**' + category + '**', '');
        for (const entry of entries) {
          lines.push('- **' + entry.type + '**');
          for (const description of entry.changedInfo) {
            const text = typeof description === 'string' ? description
              : Object.entries(description).map(([key, value]) => key + ': ' + value).join(' ');
            lines.push('  - ' + text.replace(/\n/g, '\n    '));
          }
        }
        lines.push('');
      }
    }
    return lines.join('\n');
  }).join('\n\n');
}

function openSourceNotes(versions) {
  return versions.map((version) => {
    const changes = version.changedInfo.map(({ type, description, author, pr, prUrl }) => {
      const reference = pr && prUrl ? ' ([#' + pr + '](' + prUrl + '))' : '';
      return '- **' + type + '** ' + description.replace(/\n/g, '\n  ') + (author ? ' · ' + author : '') + reference;
    });
    return [
      '### ' + version.name, '',
      '[' + version.date + '](' + version.releaseUrl + ')', '',
      ...(version.description ? [version.description, ''] : []),
      ...changes, '',
    ].join('\n');
  }).join('\n');
}

function readExamples(raw) {
  const start = (node) => node.type === 'code' ? [{
    label: node.meta?.match(/\[(.+?)\]/)?.[1] ?? node.lang ?? 'Code',
    lang: node.lang ?? 'text',
    code: node.value,
  }] : [];
  return remark().parse(raw).children.flatMap(start);
}

await rm(join(generated, 'docs'), { recursive: true, force: true });
await rm(publicDir, { recursive: true, force: true });
await mkdir(join(generated, 'docs'), { recursive: true });
await cp(join(contentDir, 'static'), publicDir, { recursive: true });

const references = apiPages(await readJson(specs.opensource));
const releases = await readJson(join(contentDir, 'releases.json'));
await writeFile(join(publicDir, 'api.json'), localizeSiteLinks(await readFile(specs.opensource, 'utf8')));
for (const [locale, { prefix, copy }] of Object.entries(locales)) {
  const directory = join(contentDir, locale);
  const routeFiles = new Map();
  const unpublished = new Set();
  const snippets = {};
  const files = (await readdir(directory, { recursive: true })).filter((file) => file.endsWith('.md')).sort();

  for (const file of files) {
    const raw = localizeSiteLinks(await readFile(join(directory, file), 'utf8'));
    const slug = file.slice(0, -3);
    if (slug.startsWith('api_docs/snippets/')) {
      snippets[slug.split('/').at(-1)] = readExamples(raw);
      continue;
    }
    const { data, body } = splitDocument(raw);
    if (data.published === false) {
      unpublished.add(slug);
      continue;
    }
    if (typeof data.title !== 'string') throw new Error('Missing document title: ' + file);
    if (slug.startsWith('open_source/open_source_api/') && !slug.startsWith('open_source/open_source_api/start/')) {
      const tail = slug.slice('open_source/open_source_api/'.length);
      redirects['/open_source/open_source_api/start/' + tail] = '/' + slug;
    }
    routeFiles.set(slug, markdown(data, body));
  }

  for (const { slug, title, openapi } of references) {
    routeFiles.set(slug, markdown({ title, openapi, apiSource: 'opensource' }));
  }

  const changes = await readYaml(join(directory, 'changelog.yml'));
  const pluginChanges = await readYaml(join(directory, 'plugin-changelog.yml'));
  routeFiles.set('changelog', localizeSiteLinks(markdown(
    { title: copy.changelog.title, description: copy.changelog.description },
    [
      '[GitHub](https://github.com/MemTensor/MemOS/releases)', '',
      '## ' + releaseTabs[0], '', releaseNotes(changes.versions, copy.changelog),
      '## ' + releaseTabs[1], '', releaseNotes(pluginChanges.versions, copy.changelog),
      '## ' + releaseTabs[2], '', openSourceNotes(releases.versions),
    ].join('\n'),
  )));

  for (const [slug, raw] of routeFiles) {
    const target = join(generated, 'docs', locale, slug + '.md');
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, raw);
  }

  const settings = await readYaml(join(directory, 'settings.yml'));
  navigation[locale] = {
    name: 'MemOS',
    children: [
      ...makeNavigation(settings.nav, prefix, routeFiles, unpublished),
      { type: 'page', name: copy.changelog.title, url: prefix + '/changelog' },
    ],
  };
  sourceByLocale[locale] = [...routeFiles.keys()];
  snippetData[locale] = snippets;

  const apiSpec = join(directory, 'api_docs/api.json');
  const apiTarget = join(publicDir, prefix, 'api_docs/api.json');
  await mkdir(dirname(apiTarget), { recursive: true });
  await writeFile(apiTarget, localizeSiteLinks(await readFile(apiSpec, 'utf8')));
  console.log(locale + ': ' + files.length + ' Markdown files, ' + Object.keys(snippets).length + ' request example files, ' + routeFiles.size + ' pages');
}
await cp(join(publicDir, 'api.json'), join(publicDir, 'en/api.json'));

redirects['/open_source/open_source_api/start/start/configuration'] = '/open_source/open_source_api/start/configuration';
const documentRedirects = createDocumentRedirects({
  basePath: site.basePath, routes: sourceByLocale, redirects, origins: siteEnvironment.origins,
});
const files = {
  navigation,
  routes: sourceByLocale,
  redirects,
  'blog-redirects': createBlogRedirects(site.basePath, siteEnvironment.origins.memtensor),
  'document-redirects': documentRedirects,
  snippets: snippetData,
  'site-environment': { environment: siteEnvironment.environment, origins: siteEnvironment.origins },
  'site-seo': siteEnvironment.publishedOrigins,
  home: { cn: cnCopy.homepage, en: enCopy.homepage },
};
for (const [name, value] of Object.entries(files)) {
  await writeFile(join(generated, name + '.json'), JSON.stringify(value));
}
await writeFile(join(generated, 'blog-redirects.edgescript.txt'), blogRedirectEdgeScript(site.basePath, siteEnvironment.origins));
await writeFile(join(generated, 'document-redirects.edgescript.txt'),
  documentRedirectEdgeScript(site.basePath, siteEnvironment.origins.memos, documentRedirects));
