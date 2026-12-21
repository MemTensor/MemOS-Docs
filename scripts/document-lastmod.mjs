import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const contentPaths = ['content/cn', 'content/en', 'content/api.json', 'content/releases.json', 'src/messages'];
const methods = new Set(['get', 'put', 'post', 'delete', 'patch', 'head', 'options', 'trace']);

function fingerprint(value) {
  return JSON.stringify(value, (_, item) => item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]))
    : item);
}

function operationFingerprints(spec) {
  const result = {};
  for (const [path, item] of Object.entries(spec.paths ?? {})) {
    for (const [method, operation] of Object.entries(item)) {
      if (!methods.has(method)) continue;
      const contents = {
        operation, parameters: item.parameters, pathServers: item.servers,
        servers: spec.servers, security: operation.security ?? spec.security,
        securitySchemes: spec.components?.securitySchemes,
      };
      const references = {};
      function collect(value) {
        if (!value || typeof value !== 'object') return;
        if (typeof value.$ref === 'string' && value.$ref.startsWith('#/') && !(value.$ref in references)) {
          const target = value.$ref.slice(2).split('/').reduce((node, key) =>
            node?.[key.replaceAll('~1', '/').replaceAll('~0', '~')], spec);
          references[value.$ref] = target ?? null;
          collect(target);
        }
        for (const child of Object.values(value)) collect(child);
      }
      collect(contents);
      result[method.toUpperCase() + ' ' + path] = fingerprint({ contents, references });
    }
  }
  return result;
}

function latest(dates) {
  return dates.length > 0 && dates.every(Boolean) ? dates.sort().at(-1) : undefined;
}

// Sitemap dates come from committed source content. Missing history and
// uncommitted changes are deliberately left undated.
export function createDocumentLastmod(appRoot, snippets) {
  function git(args) {
    try {
      return execFileSync('git', ['-c', 'core.quotepath=false', ...args], {
        cwd: appRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 32 * 1024 * 1024,
        env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
      });
    } catch { return undefined; }
  }

  if (!git(['rev-parse', '--verify', 'HEAD'])) {
    console.warn('Sitemap lastmod: Git history unavailable; dates omitted.');
    return () => undefined;
  }

  const shallowPath = git(['rev-parse', '--path-format=absolute', '--git-path', 'shallow'])?.trim();
  const boundaries = new Set(shallowPath && existsSync(shallowPath) ? readFileSync(shallowPath, 'utf8').trim().split('\n') : []);
  const dirty = git(['diff', '--name-only', '-z', 'HEAD', '--', ...contentPaths]);
  const untracked = git(['ls-files', '--others', '--exclude-standard', '-z', '--', ...contentPaths]);
  if (dirty === undefined || untracked === undefined) {
    console.warn('Sitemap lastmod: source history could not be read; dates omitted.');
    return () => undefined;
  }
  const changed = new Set([...dirty.split('\0'), ...untracked.split('\0')]);
  const fileDates = new Map();
  function fileDate(file) {
    if (changed.has(file)) return undefined;
    if (!fileDates.has(file)) {
      // Query each path separately so Git can simplify unrelated merge and
      // reverted side-branch changes for this particular document.
      const [commit, date] = (git(['log', '-1', '--format=%H%x09%cs', 'HEAD', '--', file]) ?? '').trim().split('\t');
      fileDates.set(file, boundaries.has(commit) ? undefined : date);
    }
    return fileDates.get(file);
  }

  // JSON is versioned by the values rendered on the page, independently of
  // unrelated operations, formatting changes, or settings in the same file.
  function versionedValues(file, select) {
    const current = select(JSON.parse(readFileSync(join(appRoot, file), 'utf8')));
    const committed = git(['show', 'HEAD:' + file]);
    const log = git(['log', '--format=%H%x09%cs', 'HEAD', '--', file]);
    if (!committed || !log) return {};
    let head;
    try { head = select(JSON.parse(committed)); } catch { return {}; }
    const pending = new Set(Object.keys(current).filter(key => current[key] === head[key]));
    const dates = {};
    const commits = log.trim().split('\n').map(line => line.split('\t'));
    let later = commits[0];
    let complete = true;
    for (let i = 1; i < commits.length && pending.size; i++) {
      if (boundaries.has(later[0])) { complete = false; break; }
      const [commit] = commits[i];
      const before = git(['show', commit + ':' + file]);
      let values;
      if (before === undefined) {
        // A deleted or renamed source really was absent at this revision. An
        // unavailable Git object, however, cannot establish a modification date.
        if (git(['ls-tree', commit, '--', file]) !== '') { complete = false; break; }
        values = {};
      } else {
        try { values = select(JSON.parse(before)); } catch {
          // Malformed historical JSON could not have generated API pages.
          // Compare valid versions without dating the malformed revision.
          if (boundaries.has(commit)) { complete = false; break; }
          continue;
        }
      }
      for (const key of pending) {
        if (current[key] !== values[key]) {
          dates[key] = later[1];
          pending.delete(key);
        }
      }
      later = commits[i];
    }
    if (complete && !boundaries.has(later[0])) for (const key of pending) dates[key] = later[1];
    return dates;
  }

  const messages = Object.fromEntries(['cn', 'en'].map(locale => [locale,
    versionedValues(`src/messages/${locale}.json`, value => ({
      homepage: fingerprint(value.homepage), changelog: fingerprint(value.changelog),
    })),
  ]));
  const apis = {
    opensource: versionedValues('content/api.json', operationFingerprints),
    cn: versionedValues('content/cn/api_docs/api.json', operationFingerprints),
    en: versionedValues('content/en/api_docs/api.json', operationFingerprints),
  };

  return (locale, slug, data = {}) => {
    if (!slug) return messages[locale].homepage;
    if (slug === 'changelog') return latest([
      messages[locale].changelog, fileDate(`content/${locale}/changelog.yml`),
      fileDate(`content/${locale}/plugin-changelog.yml`), fileDate('content/releases.json'),
    ]);
    const dates = [];
    if (!slug.startsWith('api-reference/')) dates.push(fileDate(`content/${locale}/${slug}.md`));
    if (data.openapi) {
      const source = data.apiSource ?? locale;
      const [method, route] = data.openapi.trim().split(/\s+/, 2);
      dates.push(apis[source][method.toUpperCase() + ' ' + route]);
      if (source !== 'opensource') {
        const path = route.slice(1).replaceAll('/', '_');
        const key = snippets[locale][path] ? path : slug.split('/').at(-1);
        if (snippets[locale][key]?.length) dates.push(fileDate(`content/${locale}/api_docs/snippets/${key}.md`));
      }
    }
    return latest(dates);
  };
}
