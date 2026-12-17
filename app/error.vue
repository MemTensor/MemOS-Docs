<script setup lang="ts">
import type { NuxtError } from '#app'
import { memosBlogUrl } from '~~/shared/docs-routing.mjs'

const { locale } = useI18n()
const { localize: localePath } = useDocsPaths()
const props = defineProps<{
  error: NuxtError
}>()

if (props.error?.statusCode === 404) {
  navigateTo(localePath('/'))
}

useHead({
  htmlAttrs: {
    lang: 'en'
  }
})

const { data: navigation } = await useAsyncData('navigation', () => queryCollectionNavigation('docs'))
const { data: files } = useLazyAsyncData('search', () => queryCollectionSearchSections('docs'), {
  server: false
})

const searchNavigation = computed(() => localizeBlogSearchNavigation(navigation.value || [], locale.value))
const searchFiles = computed(() => (files.value || []).map(file => ({
  ...file,
  id: memosBlogUrl(file.id, locale.value) ?? file.id
})))

provide('navigation', searchNavigation)
</script>

<template>
  <UApp>
    <AppHeader />

    <template v-if="error?.statusCode !== 404">
      <UError :error="error" />
    </template>

    <AppFooter />

    <ClientOnly>
      <LazyUContentSearch
        :files="searchFiles"
        :navigation="searchNavigation"
      />
    </ClientOnly>
  </UApp>
</template>
