import { legacyDocPath, memosDocPath } from '~~/shared/docs-routing.mjs'

export function useDocsPaths() {
  const { docsIntegrated } = useRuntimeConfig().public
  const { locale } = useI18n()
  const localePath = useLocalePath()

  return {
    docsIntegrated,
    localize: (path: string, language = locale.value) => docsIntegrated
      ? memosDocPath(path, language)
      : localePath(path, language),
    legacyPath: (path: string) => docsIntegrated ? legacyDocPath(path) : path
  }
}
