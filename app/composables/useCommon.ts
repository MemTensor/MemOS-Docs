import { getHomePath } from '~/utils'
import { localizeMemosProductLink } from '~~/shared/docs-routing.mjs'

export function useHomeUrl(basePath: string = '/', locale: string = 'cn') {
  return getHomePath(basePath, locale)
}

export function useDashboardUrl(basePath: string = '/', locale: string = 'cn') {
  const { $config } = useNuxtApp()
  const baseUrl = $config.public.dashboardUrl || 'https://memos-dashboard.openmem.net'
  const prefix = locale === 'cn' ? '/cn' : ''

  return `${baseUrl}${prefix}${basePath}`
}

export function useDashboardLoginUrl(redirectPath: string = '/quickstart/', locale: string = 'cn') {
  const { $config } = useNuxtApp()
  const baseUrl = $config.public.dashboardUrl || 'https://memos-dashboard.openmem.net'
  const prefix = locale === 'cn' ? '/cn' : ''
  const fromPath = `${prefix}${redirectPath}`

  return `${baseUrl}${prefix}/login/?from=${encodeURIComponent(fromPath)}`
}

export function usePlaygroundUrl(basePath: string = '/', locale: string = 'cn') {
  const { $config } = useNuxtApp()
  const baseUrl = $config.public.playgroundUrl || 'https://memos-playground.openmem.net'
  const prefix = locale === 'cn' ? '/cn' : ''

  return `${baseUrl}${prefix}${basePath}`
}

export function useLangPath(basePath: string = '/', locale: string = 'cn') {
  const prefix = locale === 'cn' ? '/cn' : ''

  return `${prefix}${basePath}`
}

export function useGithubUrl() {
  const { $config } = useNuxtApp()

  return $config.public.githubMemosUrl || 'https://github.com/MemTensor/MemOS'
}

export function useOpenMemUrl(locale: string) {
  const { homeDomain, openMemUrl } = useRuntimeConfig().public
  return localizeMemosProductLink(openMemUrl || 'https://openmem.net/', locale, homeDomain)
}
