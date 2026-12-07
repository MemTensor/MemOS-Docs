import { legacyDocPath, localizeMemosProductLink, memosDocPath } from '~~/shared/docs-routing.mjs'

export function useDocsPaths() {
  const { docsIntegrated, homeDomain } = useRuntimeConfig().public
  const { locale } = useI18n()
  const localePath = useLocalePath()

  const localizeLink = (href: string, language = locale.value) => {
    const path = docsIntegrated ? memosDocPath(href, language) : href
    return localizeMemosProductLink(path, language, homeDomain)
  }

  return {
    localizeLink,
    docsIntegrated,
    localize: (path: string, language = locale.value) => docsIntegrated
      ? localizeLink(path, language)
      : localePath(path, language),
    legacyPath: (path: string) => docsIntegrated ? legacyDocPath(path) : path
  }
}
