<script setup lang="ts">
import UIProseCard from '@nuxt/ui-pro/runtime/components/prose/Card.vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{ to?: string | object }>()
const { localizeLink } = useDocsPaths()
const to = computed(() => typeof props.to === 'string' ? localizeLink(props.to) : props.to)
</script>

<template>
  <UIProseCard v-bind="$attrs" :to="to">
    <slot />
    <template v-if="$slots.title" #title>
      <slot name="title" />
    </template>
  </UIProseCard>
</template>
