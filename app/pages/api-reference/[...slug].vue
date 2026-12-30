<script setup lang="ts">
import { buildDocDescription, formatDocTitle } from '~/utils/doc-description'

const { t, locale } = useI18n()
const { getOpenApi, getApiByRoute, apiNavData } = useOpenApi('openapi', 'api-reference')
await getOpenApi()

const route = useRoute()
const apiData = computed(() => getApiByRoute(route))
// The shared Product API schema has English operation descriptions only.
const descriptionsCn: Record<string, string> = {
  '/product/add': '通过 MemOS API 为指定用户添加记忆。',
  '/product/chat/complete': '与指定用户的 MemOS 记忆进行对话，非流式返回完整响应。',
  '/product/chat/stream': '与指定用户的 MemOS 记忆进行对话，通过 SSE 流式接收响应。',
  '/product/chat/stream/playground': '在 MemOS Playground 中为指定用户发起对话，通过 SSE 流式接收响应。',
  '/product/exist_mem_cube_id': '查询指定的 MemCube ID 是否存在。',
  '/product/delete_memory': '删除指定用户的记忆，可按记忆 ID、文件 ID 或筛选条件选择删除范围。',
  '/product/feedback': '为指定用户的记忆提交反馈。',
  '/product/get_all': '查询指定用户某一类型的全部记忆，或根据搜索条件返回记忆子图。',
  '/product/scheduler/allstatus': '查看记忆调度器的详细状态，包括运行中的任务和队列指标。',
  '/product/get_memory': '按页查询指定用户的记忆列表。',
  '/product/get_memory/{memory_id}': '按记忆 ID 查询一条指定的记忆。',
  '/product/scheduler/status': '查询 MemOS 记忆调度器的运行状态。',
  '/product/scheduler/task_queue_status': '查询指定用户的记忆调度队列积压情况和待处理任务状态。',
  '/product/suggestions': '根据指定用户的语言偏好获取建议查询。',
  '/product/get_user_names_by_memory_ids': '使用一组记忆 ID 查询其关联的用户名。',
  '/product/search': '使用 MemOS API 检索指定用户的记忆。',
  '/product/scheduler/wait/stream': '通过服务器发送事件（SSE）流式查看记忆调度进度。',
  '/product/scheduler/wait': '等待指定用户的记忆调度器进入空闲状态。',
}
const apiSectionLabel = computed(() => locale.value === 'cn' ? '开源 API 参考' : 'Open Source API Reference')
const apiTitle = computed(() => {
  const summary = apiData.value?.summary
  if (typeof summary === 'string' && summary.trim()) return summary.trim()
  return apiData.value?.path
})

useHead(() => ({
  title: formatDocTitle({
    title: apiTitle.value,
    section: apiSectionLabel.value,
    locale: locale.value
  }),
  meta: [{
    name: 'description',
    content: buildDocDescription({
      desc: locale.value === 'cn' ? descriptionsCn[apiData.value?.path ?? ''] : undefined,
      apiDescription: apiData.value?.description,
      title: apiTitle.value,
      section: apiSectionLabel.value,
      locale: locale.value
    })
  }]
}))

const navigation = computed(() => [
  {
    title: t('dashboard.nav.apiReference'),
    children: apiNavData.value
  }
])
</script>

<template>
  <ApiPage
    api-name="openapi"
    :data="apiData"
    :navigation="navigation"
  />
</template>
