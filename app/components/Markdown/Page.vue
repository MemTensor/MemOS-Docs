<script setup lang="ts">
import DocsProseA from '~/components/DocsProseA.vue'
import DocsProseCard from '~/components/DocsProseCard.vue'
import DocsProseNote from '~/components/DocsProseNote.vue'
import type { ContentNavigationItem } from '@nuxt/content'

const route = useRoute()
const { toc } = useAppConfig()
const navigation = inject<ContentNavigationItem[]>('navigation', [])
const { locale } = useI18n()
const { legacyPath, localizeHtmlLinks } = useDocsPaths()
const markdownComponents = { a: DocsProseA, card: DocsProseCard, note: DocsProseNote }

// Remove trailing slash to match content path
const normalizedPath = route.path.replace(/\/$/, '') || '/'
const docsPath = locale.value === 'cn' ? legacyPath(normalizedPath) : `/en${legacyPath(normalizedPath)}`
const { data: page } = await useAsyncData(docsPath, () => {
  return queryCollection('docs').path(docsPath).first()
})

// Watch locale changes and refresh content
watch(locale, async (_newLocale: string) => {
  await refreshNuxtData(normalizedPath)
})

if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}

const surround = await useSurroundWithDesc(normalizedPath, navigation.value || [], locale.value, legacyPath)

const description = computed(() => {
  const frontmatterDesc = Object.keys(page.value || {}).includes('desc') ? page.value?.desc : undefined
  const html = frontmatterDesc
    // Process code blocks
    ?.replace(/(?:<code>|`)(.*?)(?:<\/code>|`)/g, '<code class="px-1.5 py-0.5 text-sm font-mono font-medium rounded-md inline-block border border-muted text-highlighted bg-muted">$1</code>')
    // Process bold text
    .replace(/(?:<strong>|\*\*)(.*?)(?:<\/strong>|\*\*)/g, '<strong style="color: var(--ui-text-highlighted)">$1</strong>')
    // Process links [text](url)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-primary hover:underline">$1</a>')
  return localizeHtmlLinks(html)
})
</script>

<template>
  <UContainer>
    <UPage v-if="page">
      <UPageHeader
        :title="page.title"
        :links="page.links"
      >
        <template #description>
          <div
            v-if="page.avatar"
            class="flex items-center gap-4 mb-4"
          >
            <img
              :src="page.avatar.src"
              :alt="page.avatar.alt"
              class="w-12 h-12 rounded-full object-cover"
            >
          </div>
          <img
            v-if="page.banner"
            :src="page.banner"
            alt="MemOS Banner"
            class="w-full mt-4 rounded-lg object-cover"
          >
          <div
            v-if="description"
            v-html="description"
          />
        </template>
      </UPageHeader>

      <!-- Document content -->
      <UPageBody>
        <ContentRenderer
          :components="markdownComponents"
          v-if="page"
          :value="page"
        />

        <USeparator v-if="surround?.length" />

        <!-- <UContentSurround :surround="surround" /> -->
      </UPageBody>
      <template #right>
        <UContentToc
          :title="toc?.title"
          :links="page.body?.toc?.links"
        />
      </template>
    </UPage>
  </UContainer>
</template>
