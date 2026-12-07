export const legacyDocsOrigin = 'https://memos-docs.openmem.net'
export const memosDocsOrigins = {
  prod: 'https://memos.memtensor.com',
  pre: 'https://memos-pre.memtensor.com'
}
export const memosDocsOutput = '.output-memos'
export const memosDocsPrefix = 'docs'
export const memosDocsDirectories = {
  cn: memosDocsPrefix,
  en: `${memosDocsPrefix}/en`
}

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
  if (href === legacyDocsOrigin || href.startsWith(legacyDocsOrigin + '/')) {
    href = href.slice(legacyDocsOrigin.length) || '/'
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
 * Recover the original locale-specific content path from a published URL.
 * @param {string} pathname
 */
export function legacyDocPath(pathname) {
  return pathname.replace(/^\/docs(?:\/(en))?(?=\/|$)/, (_, english) => english ? '' : '/cn') || '/'
}
