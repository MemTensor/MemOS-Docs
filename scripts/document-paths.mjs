import { createBlogRedirects, normalizeBlogPath } from './blog-redirects.mjs';

const documentFile = /\.(?:md|txt|json|xml|svg|png|jpe?g|webp|gif|pdf)$/i;
const configurationSlug = 'open_source/modules/mos/users_configurations';
const configurationAnchors = {
  'configuration-overview': '配置概述',
  'mos-configuration': 'mos配置',
  'llm-configuration': 'llm配置',
  'memreader-configuration': 'memreader配置',
  'memcube-configuration': 'memcube配置',
  'memory-configuration': '记忆配置',
  'embedder-configuration': '嵌入器配置',
  'vector-database-configuration': '向量数据库配置',
  'graph-database-configuration': '图数据库配置',
  'scheduler-configuration': '调度器配置',
  'initialization-methods': '初始化方法',
  'configuration-examples': '配置样例',
};

/** @param {string} title */
export function apiReferenceSlug(title) {
  return title.split(' ').join('-').toLowerCase();
}

/** @typedef {'cn' | 'en'} Locale */

/** @param {Locale} locale */
export function localPath(locale, slug = '') {
  return (locale === 'en' ? '/en' : '') + '/' + (slug ? slug.replace(/\/$/, '') + '/' : '');
}

/** @param {{basePath: string, routes: Record<Locale, string[]>, redirects: Record<string, string>, memosOrigin: string, memtensorOrigin: string}} config */
export function createDocumentPaths({ basePath, routes, redirects, memosOrigin, memtensorOrigin }) {
  const pages = { cn: new Set(routes.cn), en: new Set(routes.en) };
  const blogRedirects = createBlogRedirects(basePath, memtensorOrigin);

  function publishedPath(path) {
    return path.startsWith('/cn' + basePath + '/') ? path.slice(3) : path;
  }

  /** @param {Locale} locale */
  function hasDoc(locale, slug = '') {
    if (!slug || pages[locale].has(slug)) return true;
    if (slug.includes('%')) {
      try { return pages[locale].has(decodeURI(slug)); } catch { return false; }
    }
    return false;
  }

  /** @param {string} href @param {Locale} locale */
  function contentLink(href, locale, currentSlug = '') {
    if (href.startsWith('#') && locale === 'cn' && currentSlug === configurationSlug) {
      const corrected = configurationAnchors[href.slice(1)];
      return corrected ? '#' + corrected : href;
    }
    if (!href || /^[?#]/.test(href) || href.startsWith('//')) return href;
    let target = href;
    let requestedLocale = locale;
    if (/^https?:\/\//i.test(href)) {
      const url = new URL(href);
      if (url.origin !== memosOrigin) return href;
      const blog = blogRedirects[normalizeBlogPath(url.pathname, basePath)];
      if (blog) return blog + url.search + url.hash;
      const pathname = publishedPath(url.pathname);
      if (!(pathname === basePath || pathname.startsWith(basePath + '/'))) return href;
      target = pathname + url.search + url.hash;
    } else if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return href;
    else if (!href.startsWith('/')) target = new URL(href, 'https://docs.local/' + currentSlug).href.slice('https://docs.local'.length);

    const [, rawPath, suffix] = target.match(/^([^?#]*)(.*)$/);
    const publishedBlog = blogRedirects[normalizeBlogPath(rawPath, basePath)];
    if (publishedBlog) return publishedBlog + suffix;
    const path = publishedPath(rawPath);
    const builtPath = path === basePath || path.startsWith(basePath + '/');
    const relativePath = builtPath ? path.slice(basePath.length) || '/' : path;
    const linkedLocale = /** @type {Locale | undefined} */ (relativePath.match(/^\/(cn|en)(?=\/|$)/)?.[1]);
    if (linkedLocale) requestedLocale = linkedLocale;
    else if (builtPath) requestedLocale = 'cn';
    const localePath = (linkedLocale ? relativePath.slice(3) : relativePath) || '/';
    const blog = blogRedirects[normalizeBlogPath(basePath + localPath(requestedLocale, localePath.slice(1)), basePath)];
    if (blog) return blog + suffix;
    if (/^\/(?:assets\/|\.well-known\/|icon\.svg$)/.test(localePath)) return localePath + suffix;
    const normalized = localePath.replace(/\/$/, '') || '/';
    const markdownAlias = normalized.endsWith('.md');
    const alias = markdownAlias ? normalized.slice(0, -3) : normalized.replace(/\/index\.html$/, '');
    let redirect = redirects[alias];
    if (!redirect && alias.includes('%')) {
      try { redirect = redirects[decodeURI(alias)]; } catch { /* Preserve invalid URL encodings. */ }
    }
    const slug = (redirect ? encodeURI(redirect) + (markdownAlias ? '.md' : '') : normalized).replace(/^\//, '');
    if (slug === 'open_source/getting_started/examples' && suffix === '#example-5-hybrid') {
      return localPath('en', slug) + suffix;
    }
    const alternate = requestedLocale === 'cn' ? 'en' : 'cn';
    const candidate = slug.replace(/\.md$/, '');
    const language = !hasDoc(requestedLocale, candidate) && hasDoc(alternate, candidate) ? alternate : requestedLocale;
    return documentFile.test(slug) ? localPath(language) + slug + suffix : localPath(language, slug) + suffix;
  }

  /** @param {string} src @param {Locale} locale @param {string} currentSlug */
  function contentImage(src, locale, currentSlug) {
    const target = contentLink(src, locale, currentSlug);
    return target.startsWith('/') && !target.startsWith('//') ? basePath + target : target;
  }

  return { hasDoc, contentLink, contentImage };
}
