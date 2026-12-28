<script setup lang="ts">
import UIProseNote from '@nuxt/ui-pro/runtime/components/prose/callout/Note.vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{ to?: string | object }>()
const { localizeLink } = useDocsPaths()
const to = computed(() => typeof props.to === 'string' ? localizeLink(props.to) : props.to)
</script>

<template>
  <UIProseNote
    v-bind="$attrs"
    :to="to"
  >
    <slot />
  </UIProseNote>
</template>
