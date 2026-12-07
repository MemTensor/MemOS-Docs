<script setup lang="ts">
import UIProseA from '@nuxt/ui-pro/runtime/components/prose/A.vue'

const props = defineProps<{
  href?: string
  target?: '_blank' | '_parent' | '_self' | '_top' | null
  class?: string
}>()
const route = useRoute()
const { legacyPath, localize } = useDocsPaths()
const href = computed(() => {
  const link = props.href
  if (!link || /^(?:[a-z][a-z\d+.-]*:|[/?#])/i.test(link)) return link && localize(link)

  // Existing relative links are authored against the document's filename.
  const base = 'https://docs.invalid' + legacyPath(route.path).replace(/\/$/, '')
  const url = new URL(link, base)
  return localize(url.pathname.replace(/\.md$/, '') + url.search + url.hash)
})
</script>

<template>
  <UIProseA v-bind="props" :href="href">
    <slot />
  </UIProseA>
</template>
