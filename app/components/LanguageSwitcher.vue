<script setup lang="ts">
import { memosDocAnchorTranslations } from '#build/memos-doc-pages.mjs'
import { memosBlogUrl } from '~~/shared/docs-routing.mjs'

const { locale, setLocale } = useI18n()
const route = useRoute()
const router = useRouter()
const { docsIntegrated, languageVersions, localize } = useDocsPaths()

// The prerendered URL has no fragment or visitor query.
const locationReady = ref(false)
onMounted(() => {
  locationReady.value = true
})

const targetLocale = computed(() => locale.value === 'cn' ? 'en' : 'cn')

const targetLocation = computed(() => {
  if (!docsIntegrated) return undefined
  const versions = languageVersions(route.path)
  const translation = versions.find(version => version.locale === targetLocale.value)
  const current = versions.find(version => version.locale === locale.value)
  const anchor = current && memosDocAnchorTranslations.get(current.path)?.get(route.hash.slice(1))
  const target = {
    path: translation?.path ?? localize('/', targetLocale.value),
    query: locationReady.value ? route.query : undefined,
    hash: locationReady.value && anchor ? `#${anchor}` : ''
  }
  return memosBlogUrl(router.resolve(target).href, targetLocale.value) ?? target
})

function switchLegacyLanguage() {
  if (docsIntegrated) return
  window.setLocaleCookie(targetLocale.value)
  return setLocale(targetLocale.value)
}
</script>

<template>
  <ULink
    :to="targetLocation"
    raw
    type="button"
    class="group inline-flex items-center justify-center h-8 w-8 shrink-0 cursor-pointer border border-slate-300 dark:border-slate-600 rounded-md hover:border-slate-400 dark:hover:border-slate-100"
    :aria-label="$t('header.switchLanguage')"
    @click="switchLegacyLanguage"
  >
    <LocaleSwitch class="size-4 text-slate-600 group-hover:text-slate-900 dark:text-slate-400 dark:group-hover:text-slate-100" />
  </ULink>
</template>
