<script setup lang="ts">
const { locale, setLocale } = useI18n()
const route = useRoute()
const { docsIntegrated, languageVersions, localize } = useDocsPaths()

const targetLocale = computed(() => locale.value === 'cn' ? 'en' : 'cn')

const targetLocation = computed(() => {
  if (!docsIntegrated) return undefined
  const translation = languageVersions(route.path).find(version => version.locale === targetLocale.value)
  return {
    path: translation?.path ?? localize('/', targetLocale.value),
    query: route.query,
    hash: translation ? route.hash : ''
  }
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
