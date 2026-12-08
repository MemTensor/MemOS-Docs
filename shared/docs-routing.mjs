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

const productUrl = /^https?:\/\/memos(?:-pre)?\.(?:openmem\.net|memtensor\.com)(?=[/?#]|$)/i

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

// Older articles still link to these names for sections now organized by product.
const legacySectionLinks = new Map([
  ['/api', '/api_docs/start/overview'],
  ['/best-practices', '/open_source/best_practice/memory_structure_design'],
  ['/faq', '/memos_cloud/support/faq']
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
  if (/^\/docs(?:\/|$)/.test(pathname)) return href
  if (/^\/(assets\/|icon\.svg$)/.test(pathname)) return '/docs' + href

  const language = pathname.match(/^\/(cn|en)(?=\/|$)/)?.[1] ?? locale
  const originalPath = pathname.replace(/^\/(cn|en)(?=\/|$)/, '').replace(/\/$/, '')
  const path = legacySectionLinks.get(originalPath) ?? originalPath
  const prefix = '/' + memosDocsDirectories[language === 'cn' ? 'cn' : 'en']
  const isFile = /\.(?:md|txt|json|xml|svg|png|jpe?g|webp|gif|pdf)$/i.test(path)
  return prefix + path + (isFile ? '' : '/') + suffix
}

/**
 * Format Markdown link destinations the same way as HTML links.
 * @param {string} text
 * @param {string} locale
 * @param {{ docsIntegrated: boolean, homeDomain: string, rootRelative?: boolean }} options
 */
export function localizeMemosMarkdownLinks(text, locale, { docsIntegrated, homeDomain, rootRelative = false }) {
  return text.replace(/(\]\()([^\s)]+)(?=\s|\))/g, (_, start, href) => {
    const path = docsIntegrated && (rootRelative || legacyDocsUrl.test(href))
      ? memosDocPath(href, locale)
      : href
    return start + localizeProductLink(path, locale, homeDomain)
  })
}

/**
 * Recover the original locale-specific content path from a published URL.
 * @param {string} pathname
 */
export function legacyDocPath(pathname) {
  return pathname.replace(/^\/docs(?:\/(en))?(?=\/|$)/, (_, english) => english ? '' : '/cn') || '/'
}
