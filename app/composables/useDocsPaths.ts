import { memosDocPages, memosPublishedDocPages } from '#build/memos-doc-pages.mjs'
import { getMemosDocLanguageVersions, legacyDocPath, localizeMemosHtmlLinks, localizeMemosPlatformLink, localizeProductLink, memosContentDocPath, memosDocPath } from '~~/shared/docs-routing.mjs'

export function useDocsPaths() {
  const { docsIntegrated, homeDomain } = useRuntimeConfig().public
  const { locale } = useI18n()
  const localePath = useLocalePath()

  const localizeLink = (href: string) => {
    const path = docsIntegrated ? memosContentDocPath(href, locale.value, memosDocPages) : href
    const localized = localizeProductLink(path, locale.value, homeDomain)
    return docsIntegrated ? localizeMemosPlatformLink(localized, locale.value) : localized
  }

  return {
    languageVersions: (path: string) => getMemosDocLanguageVersions(path, memosPublishedDocPages),
    localizeLink,
    localizeHtmlLinks: (html?: string | null) => docsIntegrated && html
      ? localizeMemosHtmlLinks(html, localizeLink)
      : html,
    docsIntegrated,
    localize: (path: string, language = locale.value) => docsIntegrated
      ? localizeProductLink(memosDocPath(path, language), language, homeDomain)
      : localePath(path, language),
    legacyPath: (path: string) => docsIntegrated ? legacyDocPath(path) : path
  }
}
