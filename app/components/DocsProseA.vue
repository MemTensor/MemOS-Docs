<script setup lang="ts">
import UIProseA from '@nuxt/ui-pro/runtime/components/prose/A.vue'

const props = defineProps<{
  href?: string
  target?: '_blank' | '_parent' | '_self' | '_top' | null
  class?: string
}>()
const route = useRoute()
const router = useRouter()
const { docsIntegrated, legacyPath, localizeLink } = useDocsPaths()
const href = computed(() => {
  const link = props.href
  if (!link || !docsIntegrated || /^(?:[a-z][a-z\d+.-]*:|[/?#])/i.test(link)) return link && localizeLink(link)

  // Existing relative links are authored against the document's filename.
  const base = 'https://docs.invalid' + legacyPath(route.path).replace(/\/$/, '')
  const url = new URL(link, base)
  return localizeLink(url.pathname.replace(/\.md$/, '') + url.search + url.hash)
})

const to = computed(() => {
  const link = href.value
  if (!docsIntegrated || !props.target || props.target === '_self' || !link?.startsWith('/docs/')) return

  // ProseA forwards this route object to ULink, preserving the slash in new tabs.
  const { path, query, hash } = router.resolve(link)
  return { path, query, hash }
})
</script>

<template>
  <UIProseA
    v-bind="props"
    :href="href"
    :to="to"
  >
    <slot />
  </UIProseA>
</template>
