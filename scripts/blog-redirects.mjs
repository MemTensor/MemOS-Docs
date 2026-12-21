import migratedBlogs from '../content/migrated-blogs.json' with { type: 'json' };

/** @param {string} basePath @param {string} memtensorOrigin */
export function createBlogRedirects(basePath, memtensorOrigin) {
  return Object.fromEntries(Object.entries(migratedBlogs).flatMap(([locale, slugs]) => {
    const prefix = locale === 'en' ? '/en' : '';
    return ['', ...slugs].map(slug => [
      basePath + prefix + '/usecase/blog' + (slug ? '/' + slug : ''),
      memtensorOrigin + prefix + '/blogs/' + (slug ? slug.replaceAll('_', '-') + '/' : ''),
    ]);
  }));
}

// Use the same path normalization as the CDN rule for historical document URLs.
/** @param {string} pathname @param {string} basePath */
export function normalizeBlogPath(pathname, basePath) {
  let path = pathname.replace(/\/index\.html$/, '/').replace(/\/$/, '').replace(/\.md$/, '');
  if (path.startsWith('/cn' + basePath + '/')) path = path.slice(3);
  if (path.startsWith(basePath + '/cn/')) path = basePath + path.slice(basePath.length + 3);
  return path;
}

/** @param {string} basePath @param {{memos: string, memtensor: string}} origins */
export function blogRedirectEdgeScript(basePath, origins) {
  const rules = createBlogRedirects(basePath, origins.memtensor);
  const entries = Object.entries(rules).map(([path, target]) => `    '${path}' = '${target}'`).join(',\n');
  const prefix = basePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return `blog_routes = [\n${entries}\n]

if and(req_host('${new URL(origins.memos).hostname}'), or(req_method('GET'), req_method('HEAD'))) {
    blog_key = gsub_re(req_uri(), '/index[.]html$', '/')
    blog_key = gsub_re(blog_key, '/$', '')
    blog_key = gsub_re(blog_key, '[.]md$', '')
    blog_key = gsub_re(blog_key, '^/cn${prefix}/', '${basePath}/')
    blog_key = gsub_re(blog_key, '^${prefix}/cn/', '${basePath}/')
    blog_target = get(blog_routes, blog_key)
    if blog_target {
        rewrite(blog_target, 'redirect', 301)
    }
}
`;
}
