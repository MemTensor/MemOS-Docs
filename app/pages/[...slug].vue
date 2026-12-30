<script setup lang="ts">
import DocsProseA from '~/components/DocsProseA.vue'
import DocsProseCard from '~/components/DocsProseCard.vue'
import DocsProseNote from '~/components/DocsProseNote.vue'
import type { ContentNavigationItem } from '@nuxt/content'
import type { FlatPathProps } from '~/utils/openapi'
import {
  buildDocDescription,
  formatDocTitle,
  resolveDocSectionContext
} from '~/utils/doc-description'

const route = useRoute()
const { toc } = useAppConfig()
const navigation = inject<Ref<ContentNavigationItem[]>>('navigation')
const fullNavigation = inject<Ref<ContentNavigationItem[]>>('fullNavigation')

const { t, locale } = useI18n()
const { legacyPath, localizeHtmlLinks } = useDocsPaths()
const markdownComponents = { a: DocsProseA, card: DocsProseCard, note: DocsProseNote }

const isDocumentTypeHeading = (link: ContentNavigationItem) => {
  return link.page === false && ['技术教程', '博客', 'Tutorials', 'Blog'].includes(link.title)
}

const getDocumentTypeHeadingIcon = (link: ContentNavigationItem) => {
  return isDocumentTypeHeading(link) && typeof link.icon === 'string' ? link.icon : undefined
}

// Remove trailing slash to match content path. Keep it reactive because this
// catch-all page is reused during client-side navigation.
const normalizedPath = computed(() => route.path.replace(/\/$/, '') || '/')
const docsPath = computed(() => locale.value === 'cn' ? legacyPath(normalizedPath.value) : `/en${legacyPath(normalizedPath.value)}`)

const { data: page } = await useAsyncData(
  () => `docs-page-${locale.value}-${normalizedPath.value}`,
  () => queryCollection('docs').path(docsPath.value).first(),
  { watch: [docsPath] }
)

// OpenAPI integration
const apiData = shallowRef<FlatPathProps | undefined>(undefined)
const openApiOperation = page.value?.meta?.['openapi']
const openApiLocale = locale.value
if (typeof openApiOperation === 'string') {
  const { getOpenApi, paths } = useOpenApi('dashboardApi', 'dashboard/api')
  provide('collectionName', 'dashboardApi')
  await getOpenApi()

  const [method, path] = openApiOperation.split(' ')

  if (method && path) {
    apiData.value = paths.value.find(p => p.path === path && p.method.toLowerCase() === method.toLowerCase()) as unknown as FlatPathProps
  }
}

const pageValue = page.value as unknown as { body: { value: [string, object][] }, path: string }
if (import.meta.server) {
  useContent(pageValue)
}

if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}

const { data: surround } = await useAsyncData(
  () => `surround-${locale.value}-${normalizedPath.value}`,
  () => useSurroundWithDesc(normalizedPath.value, navigation?.value || [], locale.value, legacyPath),
  { watch: [locale, navigation, normalizedPath] }
)

const parentSection = computed(() => {
  if (!navigation?.value) return ''

  const normalize = (p: string) => p.replace(/\/$/, '')

  const find = (items: ContentNavigationItem[], parent: string): string => {
    for (const item of items) {
      if (item.path && normalize(item.path) === normalizedPath.value) {
        return parent
      }
      if (item.children) {
        const found = find(item.children, item.title || parent)
        if (found) return found
      }
    }
    return ''
  }

  return find(navigation.value, '')
})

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

const links = computed(() => {
  const links = []
  if (toc?.bottom?.edit) {
    links.push({
      icon: 'i-lucide-external-link',
      label: 'community.edit',
      to: `${toc.bottom.edit}/${page?.value?.stem}.${page?.value?.extension}`,
      target: '_blank'
    })
  }

  return [...links, ...(toc?.bottom?.links || [])].filter(Boolean).map((item) => {
    return {
      ...item,
      label: t(`${item.label}`)
    }
  })
})

const sectionContext = computed(() => resolveDocSectionContext(
  normalizedPath.value,
  fullNavigation?.value,
  locale.value,
  legacyPath(normalizedPath.value),
  page.value?.title
))

useHead(() => ({
  title: formatDocTitle({
    title: page.value?.title,
    seoTitle: page.value?.seoTitle,
    section: sectionContext.value.topSection,
    subSection: sectionContext.value.parentSection,
    hasSectionTitleConflict: sectionContext.value.hasSectionTitleConflict,
    locale: locale.value
  }),
  meta: [
    {
      name: 'description',
      content: buildDocDescription({
        seoDescription: page.value?.seoDescription,
        desc: page.value?.desc,
        lead: page.value?.lead,
        apiDescription: locale.value === openApiLocale && page.value?.meta?.['openapi'] === openApiOperation
          ? apiData.value?.description
          : undefined,
        autoDescription: page.value?.description,
        bodyNodes: page.value?.body?.value,
        title: page.value?.title,
        section: sectionContext.value.topSection,
        locale: locale.value
      })
    }
  ]
}))
</script>

<template>
  <UContainer class="doc-page-container">
    <UPage
      v-if="apiData"
      class="doc-page-grid doc-api-page-grid"
    >
      <template #left>
        <UPageAside
          v-if="navigation?.length"
          class="doc-sidebar-nav overflow-auto scrollbar-hide relative"
        >
          <div class="sidebar-right-line absolute top-0 right-0 w-px h-full bg-(--ui-border-muted,#e2e8f0)" />
          <keep-alive>
            <UContentNavigation
              :key="route.path"
              :navigation="navigation"
              highlight
              trailing-icon="i-lucide-chevron-down"
              :ui="{
                linkTrailingBadge: 'font-semibold uppercase',
                linkLeadingIcon: 'hidden',
                linkTitle: 'flex-1 min-w-0 truncate flex items-center',
                linkTrailingIcon: 'size-5 shrink-0 transform transition-transform duration-200'
              }"
            >
              <template #link-title="{ link }">
                <span class="block w-full min-w-0 max-w-full">
                  <span
                    v-if="link.children?.length && link.path && link.page !== false"
                    class="inline-flex w-full min-w-0 max-w-full cursor-pointer items-center justify-start gap-2"
                    role="link"
                    tabindex="0"
                    @click.stop="navigateTo(link.path)"
                    @keydown.enter.stop.prevent="navigateTo(link.path)"
                  >
                    <span
                      v-if="getDocumentTypeHeadingIcon(link)"
                      class="inline-flex size-4 flex-shrink-0 items-center justify-center"
                    >
                      <UIcon
                        :name="getDocumentTypeHeadingIcon(link)!"
                        class="size-4"
                      />
                    </span>
                    <span class="min-w-0 flex-1 truncate">{{ link.title }}</span>
                    <UIcon
                      v-if="link.target === '_blank'"
                      name="i-ri-external-link-line"
                      class="w-3 h-3 flex-shrink-0 text-gray-400"
                    />
                  </span>
                  <span
                    v-else
                    class="inline-flex w-full min-w-0 max-w-full items-center justify-start gap-2"
                  >
                    <span
                      v-if="getDocumentTypeHeadingIcon(link)"
                      class="inline-flex size-4 flex-shrink-0 items-center justify-center"
                    >
                      <UIcon
                        :name="getDocumentTypeHeadingIcon(link)!"
                        class="size-4"
                      />
                    </span>
                    <span class="min-w-0 flex-1 truncate">{{ link.title }}</span>
                    <UIcon
                      v-if="link.target === '_blank'"
                      name="i-ri-external-link-line"
                      class="w-3 h-3 flex-shrink-0 text-gray-400"
                    />
                  </span>
                </span>
              </template>
            </UContentNavigation>
          </keep-alive>
        </UPageAside>
      </template>

      <div class="min-w-0">
        <ApiMain
          :data="apiData"
          :headline="parentSection"
          :show-request-code="true"
          :show-surround="false"
        >
          <template
            v-if="page"
            #markdown
          >
            <ContentRenderer
              :components="markdownComponents"
              class="wrap-break-word"
              :value="page"
            />
          </template>
        </ApiMain>
        <div class="w-full min-w-0 xl:max-w-[640px]">
          <USeparator
            v-if="surround?.length"
            :ui="{
              root: 'mt-8! mb-12!'
            }"
          />

          <UContentSurround
            class="doc-api-surround mb-10"
            prev-icon="i-lucide-chevron-left"
            next-icon="i-lucide-chevron-right"
            :surround="surround"
            :ui="{
              link: 'px-4 py-3',
              linkLeading: 'mb-0 p-0 bg-transparent ring-0 group-hover:bg-transparent group-hover:ring-0',
              linkLeadingIcon: 'size-4',
              linkTitle: 'mb-0 text-sm',
              linkDescription: 'hidden'
            }"
          />
        </div>
      </div>
    </UPage>
    <UPage
      v-else-if="page"
      class="doc-page-grid"
    >
      <template #left>
        <UPageAside
          v-if="navigation?.length"
          class="doc-sidebar-nav overflow-auto scrollbar-hide relative"
        >
          <div class="sidebar-right-line absolute top-0 right-0 w-px h-full bg-(--ui-border-muted,#e2e8f0)" />
          <keep-alive>
            <UContentNavigation
              :key="route.path"
              :navigation="navigation"
              highlight
              trailing-icon="i-lucide-chevron-down"
              :ui="{
                linkTrailingBadge: 'font-semibold uppercase',
                linkLeadingIcon: 'hidden',
                linkTitle: 'flex-1 min-w-0 truncate flex items-center',
                linkTrailingIcon: 'size-5 shrink-0 transform transition-transform duration-200'
              }"
            >
              <template #link-title="{ link }">
                <span class="block w-full min-w-0 max-w-full">
                  <span
                    v-if="link.children?.length && link.path && link.page !== false"
                    class="inline-flex w-full min-w-0 max-w-full cursor-pointer items-center justify-start gap-2"
                    role="link"
                    tabindex="0"
                    @click.stop="navigateTo(link.path)"
                    @keydown.enter.stop.prevent="navigateTo(link.path)"
                  >
                    <span
                      v-if="getDocumentTypeHeadingIcon(link)"
                      class="inline-flex size-4 flex-shrink-0 items-center justify-center"
                    >
                      <UIcon
                        :name="getDocumentTypeHeadingIcon(link)!"
                        class="size-4"
                      />
                    </span>
                    <span class="min-w-0 flex-1 truncate">{{ link.title }}</span>
                    <UIcon
                      v-if="link.target === '_blank'"
                      name="i-ri-external-link-line"
                      class="w-3 h-3 flex-shrink-0 text-gray-400"
                    />
                  </span>
                  <span
                    v-else
                    class="inline-flex w-full min-w-0 max-w-full items-center justify-start gap-2"
                  >
                    <span
                      v-if="getDocumentTypeHeadingIcon(link)"
                      class="inline-flex size-4 flex-shrink-0 items-center justify-center"
                    >
                      <UIcon
                        :name="getDocumentTypeHeadingIcon(link)!"
                        class="size-4"
                      />
                    </span>
                    <span class="min-w-0 flex-1 truncate">{{ link.title }}</span>
                    <UIcon
                      v-if="link.target === '_blank'"
                      name="i-ri-external-link-line"
                      class="w-3 h-3 flex-shrink-0 text-gray-400"
                    />
                  </span>
                </span>
              </template>
            </UContentNavigation>
          </keep-alive>
        </UPageAside>
      </template>

      <UPageHeader
        :title="page.title"
        :links="page.links"
        class="doc-page-header max-w-[768px] mx-auto"
        :ui="{
          title: 'text-[1.95rem] sm:text-[2.15rem] leading-[1.14] tracking-[-0.02em] font-[650]',
          description: 'text-base sm:text-[1.0625rem] leading-7 text-muted',
          wrapper: 'flex flex-col gap-2.5',
          root: 'relative border-b border-default pt-9 pb-8'
        }"
      >
        <template #headline>
          <span
            v-if="parentSection"
            class="text-sm font-medium text-primary"
          >
            {{ parentSection }}
          </span>
        </template>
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
          <blockquote
            v-if="page.lead"
            class="doc-page-lead"
          >
            <b>{{ page.lead }}</b>
          </blockquote>
          <div v-if="description" v-html="description" />
        </template>
      </UPageHeader>

      <!-- Document content -->
      <UPageBody class="doc-page-body max-w-[768px] mx-auto">
        <ContentRenderer
          :components="markdownComponents"
          v-if="page"
          :value="page"
        />
        <USeparator v-if="surround?.length" />

        <UContentSurround
          :surround="surround"
          :ui="{
            link: 'px-4 py-3',
            linkLeading: 'mb-0 p-0 bg-transparent ring-0 group-hover:bg-transparent group-hover:ring-0',
            linkLeadingIcon: 'size-4',
            linkTitle: 'mb-0 text-sm',
            linkDescription: 'hidden'
          }"
        />
      </UPageBody>

      <template
        #right
      >
        <UContentToc
          :default-open="false"
          highlight
          :links="page.body?.toc?.links"
          :ui="{
            root: 'top-(--ui-topbar-height) lg:top-(--ui-header-height) lg:-mx-0 lg:px-0 scrollbar-hide',
            container:
              'pt-0 pb-2.5 sm:pb-4.5 lg:pt-[4.125rem] lg:pb-8 border-b border-dashed border-default lg:border-0 flex flex-col gap-0',
            trigger:
              'group w-full min-h-14 py-4 px-5 sm:px-6 -mx-4 sm:-mx-6 text-left !items-start gap-3 rounded-none border-0 border-b border-default bg-default/80 hover:bg-elevated/60 dark:hover:bg-elevated/40',
            title: 'min-w-0 flex-1 text-left',
            trailing: 'ms-auto self-center shrink-0 pt-0.5'
          }"
        >
          <template
            v-if="page.body?.toc?.links?.length"
            #leading
          >
            <UIcon
              name="i-lucide-panel-left"
              class="size-5 shrink-0 text-muted lg:hidden"
              aria-hidden="true"
            />
          </template>
          <template
            v-if="page.body?.toc?.links?.length"
            #default
          >
            <span class="text-sm font-semibold text-highlighted truncate lg:hidden">
              {{ page.title }}
            </span>
            <span class="hidden text-base font-medium text-default lg:inline">
              {{ toc?.title || $t('pageToc.onPage') }}
            </span>
          </template>
          <template
            v-if="toc?.bottom"
            #bottom
          >
            <div
              class="hidden lg:block space-y-6"
              :class="{ '!mt-6': page.body?.toc?.links?.length }"
            >
              <USeparator
                v-if="page.body?.toc?.links?.length"
                type="dashed"
              />

              <UPageLinks
                :title="t(`${toc.bottom.title}`)"
                :links="links"
              />
            </div>
          </template>
        </UContentToc>
      </template>
    </UPage>
  </UContainer>
</template>
