export const legacyDocsOrigin = 'https://memos-docs.openmem.net'
export const memosDocsOrigins = {
  prod: 'https://memos.memtensor.com',
  pre: 'https://memos-pre.memtensor.com'
}
const dashboardOrigins = {
  prod: 'https://memos-dashboard.openmem.net',
  pre: 'https://memos-dashboard-pre.openmem.net'
}
export const memosDocsOutput = '.output-memos'
export const memosDocsPrefix = 'docs'
export const memosDocsDirectories = {
  cn: memosDocsPrefix,
  en: `${memosDocsPrefix}/en`
}

const productUrl = /^https?:\/\/memos(?:-pre)?\.(?:openmem\.net|memtensor\.(?:com|net))(?=[/?#]|$)/i

export function memosProductOrigin(environment = 'prod') {
  return environment === 'pre' || environment === 'dev' ? memosDocsOrigins.pre : memosDocsOrigins.prod
}

export function memosDashboardOrigin(environment = 'prod') {
  return environment === 'pre' || environment === 'dev' ? dashboardOrigins.pre : dashboardOrigins.prod
}

const dashboardUrlPattern = /(^|[\s("'\x60<[])https?:\/\/memos-dashboard(?:-pre)?\.openmem\.net(?=$|[/?#\s"'\x60<>)\]])/gi

/**
 * Update console URLs in documentation and copyable prompts, preserving their paths and suffixes.
 * @param {string} text
 * @param {string} dashboardUrl
 */
export function localizeMemosDashboardLinks(text, dashboardUrl) {
  return text.replace(dashboardUrlPattern, (_, prefix) => prefix + dashboardUrl)
}

/** Resolve copyable example attachments using the documentation build's product origin. */
export function localizeMemosExampleFileLinks(text, homeDomain) {
  const directory = `/${memosDocsPrefix}/assets/examples/`
  return text.replaceAll(`@${directory}`, `@${homeDomain}${directory}`)
}

const platformUrl = /^https?:\/\/memos-(?:dashboard|playground)(?:-pre|-gray)?\.openmem\.net(?=[/?#]|$)/i
const platformPageWithoutSlash = /^\/(?:cn\/)?(?:quickstart|apikeys|projects|knowledgeBase|memoryList|skill|login|main\/service)$/

/**
 * Pass the document language to a Platform URL while retaining its path, query and hash.
 * @param {string} href
 * @param {string} locale
 */
export function withMemosPlatformLanguage(href, locale) {
  const url = new URL(href)
  if (platformPageWithoutSlash.test(url.pathname)) {
    url.pathname += '/'
  }
  url.searchParams.set('lang', locale === 'cn' ? 'cn' : 'en')
  return url.href
}

/** @param {string} href @param {string} locale */
export function localizeMemosPlatformLink(href, locale) {
  return platformUrl.test(href) ? withMemosPlatformLanguage(href, locale) : href
}

export function memosProductPath(path, locale) {
  const prefix = locale === 'en' ? '/en' : ''
  return prefix + path
}

/**
 * Resolve product links for this build's environment.
 * @param {string} href
 * @param {string} locale
 * @param {string} memosOrigin
 */
export function localizeProductLink(href, locale, memosOrigin) {
  const memmyOrigin = 'https://memmy.memtensor.com'
  if (memosOrigin === memosDocsOrigins.pre && /^https:\/\/memmy\.memtensor\.com(?=[/?#]|$)/.test(href)) {
    return 'https://memmy-test.memtensor.com' + href.slice(memmyOrigin.length)
  }

  if (!productUrl.test(href)) return href

  const url = new URL(href)
  const page = url.pathname.match(/^\/(?:(cn|en)(?=\/|$)\/?)?(pricing\/?)?$/)
  if (!page) return href

  const path = page[2] ? '/pricing/' : '/'
  return memosOrigin + memosProductPath(path, page[1] || locale) + url.search + url.hash
}

const legacyDocsUrl = /^https?:\/\/(?:memos-)?docs\.openmem\.net(?=[/?#]|$)/i
const legacyBlogDocsUrl = /^https?:\/\/(?:memos-docs-cn\.openmem\.net|memos-docs\.memtensor\.net)(?=[/?#]|$)/i

export function memosBlogIndexUrl(locale) {
  return locale === 'cn' ? 'https://memtensor.com/blogs/' : 'https://memtensor.com/en/blogs/'
}

/** Resolve former MemOS blog links to the equivalent MemTensor blog page. */
export function memosBlogUrl(href, locale) {
  const relative = href.startsWith('/') && !href.startsWith('//')
  if (!relative && !productUrl.test(href) && !legacyDocsUrl.test(href) && !legacyBlogDocsUrl.test(href)) return undefined

  const url = new URL(href, legacyDocsOrigin)
  const pathname = url.pathname.replace(/\/index\.html\/?$/, '').replace(/\/$/, '').replace(/\.md$/, '')
  const match = pathname.match(/^\/(?:(cn|en)\/)?(?:(docs)\/(?:(cn|en)\/)?)?(?:usecase\/)?blog(?:\/([a-z0-9_-]+))?$/i)
  if (!match) return undefined

  const [, localePrefix, docsPrefix, docsLocale, slug] = match
  const defaultLocale = docsPrefix || url.hostname === 'memos-docs-cn.openmem.net' ? 'cn' : relative ? locale : 'en'
  const language = docsLocale || localePrefix || defaultLocale
  const article = slug ? slug.replaceAll('_', '-') + '/' : ''
  return memosBlogIndexUrl(language) + article + url.search + url.hash
}

const publishedDocsPath = /^\/docs(?:\/|$)/
const docsFilePath = /\.(?:md|txt|json|xml|svg|png|jpe?g|webp|gif|pdf)$/i

// Older articles still link to these routes for pages that have moved.
const legacyDocAliases = new Map([
  ['/api', '/api_docs/start/overview'],
  ['/best-practices', '/open_source/best_practice/memory_structure_design'],
  ['/faq', '/memos_cloud/support/faq'],
  ['/memos_cloud/quick_start', '/memos_cloud/getting_started/quick_start']
])

/**
 * Convert an existing documentation link into the corresponding MemOS route.
 * Unprefixed relative-to-root links follow the language of the current document.
 * @param {string} href
 * @param {string} [locale]
 */
export function memosDocPath(href, locale = 'en') {
  if (legacyDocsUrl.test(href)) {
    const url = new URL(href)
    href = url.pathname + url.search + url.hash
    locale = 'en'
  }
  if (!href.startsWith('/') || href.startsWith('//')) return href

  const [, pathname = '', suffix = ''] = href.match(/^([^?#]*)(.*)$/) ?? []
  if (publishedDocsPath.test(pathname)) {
    const prefix = pathname.startsWith('/docs/en/') ? '/docs/en' : '/docs'
    const alias = legacyDocAliases.get(pathname.slice(prefix.length).replace(/\/$/, ''))
    if (alias) return prefix + alias + '/' + suffix
    return (docsFilePath.test(pathname) || pathname.endsWith('/') ? pathname : pathname + '/') + suffix
  }
  if (/^\/(assets\/|icon\.svg$)/.test(pathname)) return '/docs' + href

  const language = pathname.match(/^\/(cn|en)(?=\/|$)/)?.[1] ?? locale
  const originalPath = pathname.replace(/^\/(cn|en)(?=\/|$)/, '').replace(/\/$/, '')
  const path = legacyDocAliases.get(originalPath) ?? originalPath
  const prefix = '/' + memosDocsDirectories[language === 'cn' ? 'cn' : 'en']
  return prefix + path + (docsFilePath.test(path) ? '' : '/') + suffix
}

/**
 * Return both canonical language versions of a published document containing a translation.
 * @param {string} path The current document path, excluding query and hash.
 * @param {Set<string>} publishedPages
 */
export function getMemosDocLanguageVersions(path, publishedPages) {
  const current = path.endsWith('/') ? path : path + '/'
  if (!publishedPages.has(current)) return []

  const contentPath = legacyDocPath(current).replace(/^\/cn(?=\/|$)/, '') || '/'
  const chinese = memosDocPath(contentPath, 'cn')
  const english = memosDocPath(contentPath, 'en')
  if (!publishedPages.has(chinese) || !publishedPages.has(english)) return []

  return [
    { locale: 'cn', hreflang: 'zh-CN', path: chinese },
    { locale: 'en', hreflang: 'en', path: english }
  ]
}

/**
 * Resolve a document's content link in the source page's language when that page exists.
 * @param {string} href
 * @param {string} locale
 * @param {Set<string>} docPages
 */
export function memosContentDocPath(href, locale, docPages) {
  if (productUrl.test(href)) {
    const url = new URL(href)
    if (publishedDocsPath.test(url.pathname)) href = url.pathname + url.search + url.hash
  }

  const link = memosDocPath(href, locale)
  const [, pathname = '', suffix = ''] = link.match(/^([^?#]*)(.*)$/) ?? []
  if (!publishedDocsPath.test(pathname) || docsFilePath.test(pathname)) return link

  const route = legacyDocPath(pathname).replace(/^\/cn(?=\/|$)/, '') || '/'
  const preferred = memosDocPath(route, locale)
  if (docPages.has(preferred)) return preferred + suffix
  if (docPages.has(pathname)) return link

  const alternate = memosDocPath(route, locale === 'en' ? 'cn' : 'en')
  return docPages.has(alternate) ? alternate + suffix : link
}

/**
 * Localize anchor destinations in HTML descriptions while preserving their markup.
 * @param {string} html
 * @param {(href: string) => string} localizeLink
 */
export function localizeMemosHtmlLinks(html, localizeLink) {
  return html.replace(
    /(<a(?=\s)(?:[^"'<>]|"[^"]*"|'[^']*')*?\s+href\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+))/gi,
    (_, attribute, doubleQuoted, singleQuoted, unquoted) => {
      if (doubleQuoted !== undefined) return attribute + '"' + localizeLink(doubleQuoted) + '"'
      if (singleQuoted !== undefined) return attribute + '\'' + localizeLink(singleQuoted) + '\''
      return attribute + localizeLink(unquoted)
    }
  )
}

/**
 * Format Markdown link destinations the same way as HTML links.
 * @param {string} text
 * @param {string} locale
 * @param {{ docsIntegrated: boolean, homeDomain: string, rootRelative?: boolean, docPages?: Set<string> }} options
 */
export function localizeMemosMarkdownLinks(text, locale, { docsIntegrated, homeDomain, rootRelative = false, docPages }) {
  return localizeMemosExampleFileLinks(text, homeDomain).replace(/(\]\()([^\s)]+)(?=\s|\))/g, (_, start, href) => {
    const blog = memosBlogUrl(href, locale)
    if (blog) return start + blog

    let path = href
    if (docsIntegrated && (rootRelative || legacyDocsUrl.test(href))) {
      path = docPages ? memosContentDocPath(href, locale, docPages) : memosDocPath(href, locale)
    }
    const localized = localizeProductLink(path, locale, homeDomain)
    return start + (docsIntegrated ? localizeMemosPlatformLink(localized, locale) : localized)
  })
}

/**
 * Localize example attachments and keep prose link rewrites outside fenced examples.
 * @param {string} text
 * @param {string} locale
 * @param {{ homeDomain: string, docPages?: Set<string> }} options
 */
export function localizeMemosExportLinks(text, locale, { homeDomain, docPages }) {
  text = localizeMemosExampleFileLinks(text, homeDomain)
  const rewrite = (prose) => {
    const markdown = localizeMemosMarkdownLinks(prose, locale, {
      docsIntegrated: true, homeDomain, rootRelative: true, docPages
    })
    return localizeMemosHtmlLinks(markdown, (href) => {
      const blog = memosBlogUrl(href, locale)
      if (blog) return blog

      const path = docPages ? memosContentDocPath(href, locale, docPages) : memosDocPath(href, locale)
      return localizeMemosPlatformLink(localizeProductLink(path, locale, homeDomain), locale)
    })
  }

  let result = ''
  let start = 0
  let fence = ''
  for (const match of text.matchAll(/^[ \t]*(?:>[ \t]*)*(`{3,}|~{3,})([^\r\n]*)/gm)) {
    const [, marker, info] = match
    if (!fence) {
      result += rewrite(text.slice(start, match.index))
      start = match.index
      fence = marker
    } else if (marker[0] === fence[0] && marker.length >= fence.length && !info.trim()) {
      const end = match.index + match[0].length
      result += text.slice(start, end)
      start = end
      fence = ''
    }
  }
  return result + (fence ? text.slice(start) : rewrite(text.slice(start)))
}

/**
 * Recover the original locale-specific content path from a published URL.
 * @param {string} pathname
 */
export function legacyDocPath(pathname) {
  return pathname.replace(/^\/docs(?:\/(en))?(?=\/|$)/, (_, english) => english ? '' : '/cn') || '/'
}
