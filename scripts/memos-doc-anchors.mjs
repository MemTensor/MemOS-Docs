import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseMarkdown } from '@nuxtjs/mdc/runtime'
import { getMemosDocLanguageVersions, legacyDocPath } from '../shared/docs-routing.mjs'

// Match translated sections by meaning. Keep the heading IDs used in published URLs.
const sectionPairs = new Map([
  ['/open_source/modules/memories/polardb_graph_db', [
    ['功能特性', 'features'],
    ['目录结构', 'directory-structure'],
    ['快速开始', 'quick-start'],
    ['_1-安装依赖', '_1-install-dependencies'],
    ['_2-配置-polardb', '_2-configure-polardb'],
    ['方式一使用配置文件推荐', 'method-1-using-configuration-file-recommended'],
    ['方式二代码初始化', 'method-2-code-initialization'],
    ['_3-基本操作示例', '_3-basic-operation-examples'],
    ['配置详解', 'configuration-details'],
    ['polardbgraphdbconfig-参数说明', 'polardbgraphdbconfig-parameters'],
    ['多租户模式对比', 'multi-tenant-mode-comparison'],
    ['配置示例', 'configuration-examples'],
    ['示例-1物理隔离企业版推荐', 'example-1-physical-isolation-recommended-for-enterprise'],
    ['示例-2逻辑隔离saas-推荐', 'example-2-logical-isolation-recommended-for-saas'],
    ['高级特性', 'advanced-features'],
    ['_1-批量插入节点', '_1-batch-insert-nodes'],
    ['_2-复杂查询示例', '_2-complex-query-examples'],
    ['_3-向量索引优化', '_3-vector-index-optimization'],
    ['_4-连接池监控', '_4-connection-pool-monitoring'],
    ['basegraphdb-接口', 'basegraphdb-interface'],
    ['核心方法', 'core-methods'],
    ['完整方法签名示例', 'complete-method-signature-examples'],
    ['扩展开发指南', 'extension-development-guide'],
    ['参考资源', 'reference-resources'],
    ['下一步', 'next-steps']
  ]],
  ['/open_source/modules/memories/general_textual_memory', [
    ['目录', 'table-of-contents'],
    ['记忆结构', 'memory-structure'],
    ['元数据域-textualmemorymetadata', 'metadata-fields-textualmemorymetadata'],
    ['搜索机制', 'search-mechanism'],
    ['api总结-generaltextmemory', 'api-summary-generaltextmemory'],
    ['初始化', 'initialization'],
    ['核心方法', 'core-methods'],
    ['文件存储', 'file-storage'],
    ['示例用法', 'example-usage'],
    ['互联网检索', 'extension-internet-retrieval'],
    ['multimodal-reader', 'advanced-using-multimodal-reader'],
    ['开发者注意事项', 'developer-notes']
  ]]
])

async function readAnchorIds(locale, contentPath) {
  const base = join('content', locale, contentPath)
  const source = [base + '.md', join(base, 'index.md')].find(file => existsSync(file))
  if (!source) return new Set()

  const { body } = await parseMarkdown(readFileSync(source, 'utf8'), { highlight: false, toc: false })
  const ids = new Set()
  function visit(node) {
    if (typeof node.props?.id === 'string' && node.props.id) ids.add(node.props.id)
    for (const child of node.children ?? []) visit(child)
  }
  visit(body)
  return ids
}

export async function getMemosDocAnchorTranslations(publishedPages) {
  const translations = []

  for (const path of publishedPages) {
    const [chinese, english] = getMemosDocLanguageVersions(path, publishedPages)
    if (chinese?.path !== path) continue

    const contentPath = legacyDocPath(path).replace(/^\/cn(?=\/|$)/, '').replace(/\/$/, '')
    const [cnIds, enIds] = await Promise.all([
      readAnchorIds('cn', contentPath),
      readAnchorIds('en', contentPath)
    ])
    const pairs = sectionPairs.get(contentPath) ?? []
    const cnToEn = new Map(pairs)
    const enToCn = new Map(pairs.map(([cnId, enId]) => [enId, cnId]))

    if (cnToEn.size !== pairs.length || enToCn.size !== pairs.length) {
      throw new Error(`Duplicate section mapping for ${path}`)
    }
    for (const [cnId, enId] of pairs) {
      if (!cnIds.has(cnId) || !enIds.has(enId)) {
        throw new Error(`Missing section heading in ${path}#${cnId} or ${english.path}#${enId}`)
      }
    }

    for (const id of cnIds) {
      if (enIds.has(id) && !cnToEn.has(id) && !enToCn.has(id)) {
        cnToEn.set(id, id)
        enToCn.set(id, id)
      }
    }
    if (cnToEn.size) translations.push([path, [...cnToEn]], [english.path, [...enToCn]])
  }

  return translations
}
