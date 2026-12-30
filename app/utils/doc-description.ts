import type { ContentNavigationItem } from '@nuxt/content'

export interface DocSectionContext {
  topSection?: string
  parentSection?: string
  hasSectionTitleConflict: boolean
}

export interface FormatDocTitleOptions {
  title?: string
  seoTitle?: string
  section?: string
  subSection?: string
  hasSectionTitleConflict?: boolean
  locale: string
}

export interface BuildDocDescriptionOptions {
  seoDescription?: unknown
  desc?: unknown
  lead?: unknown
  apiDescription?: unknown
  autoDescription?: unknown
  bodyNodes?: unknown
  title?: string
  section?: string
  locale: string
}

const SECTION_LABEL_NORMALIZATION: Record<string, string> = {
  'API文档': 'API 文档',
  'Agent框架支持': 'Agent 框架支持',
  'Self-developed Models Overview': 'Self-developed Models'
}

const FALLBACK_SECTIONS: Array<{ prefix: string, cn: string, en: string }> = [
  { prefix: '/open_source/open_source_api/', cn: '开源 API 文档', en: 'Open Source API' },
  { prefix: '/open_source/cookbook/chapter1/', cn: '开源场景实践 第一章', en: 'Open Source Cookbook Ch.1' },
  { prefix: '/open_source/cookbook/chapter2/', cn: '开源场景实践 第二章', en: 'Open Source Cookbook Ch.2' },
  { prefix: '/open_source/cookbook/', cn: '开源场景实践', en: 'Open Source Cookbook' },
  { prefix: '/open_source/', cn: '开源项目', en: 'Open Source' },
  { prefix: '/memos_cloud/', cn: 'MemOS 云服务', en: 'MemOS Cloud' },
  { prefix: '/api_docs/', cn: 'API 文档', en: 'API Documentation' },
  { prefix: '/mcp_agent/', cn: 'Agent 框架支持', en: 'Agent Framework Support' },
  { prefix: '/openclaw/', cn: 'Agent 框架支持', en: 'Agent Framework Support' },
  { prefix: '/self_developed_model/', cn: '自研模型', en: 'Self-developed Models' },
  { prefix: '/usecase/blog/', cn: '博客', en: 'Blog' },
  { prefix: '/usecase/', cn: '技术教程', en: 'Tutorials' }
]

export function getSiteName(locale: string): string {
  return locale === 'cn' ? 'MemOS 文档' : 'MemOS Docs'
}

function normalizeSectionLabel(label?: string): string | undefined {
  const trimmed = label?.trim()
  if (!trimmed) return undefined
  return SECTION_LABEL_NORMALIZATION[trimmed] ?? trimmed
}

function normalizeCompareKey(value?: string): string {
  return (value ?? '').trim().toLowerCase().replace(/\s+/g, '')
}

function normalizeRoutePath(path: string): string {
  return path.replace(/\/$/, '') || '/'
}

function stripLocaleForFallback(path: string): string {
  return path.replace(/^\/(cn|en)(?=\/|$)/, '') || '/'
}

function resolveFallbackSection(legacyDocPath: string, locale: string): string | undefined {
  const normalized = stripLocaleForFallback(normalizeRoutePath(legacyDocPath))
  const withSlash = normalized.endsWith('/') ? normalized : `${normalized}/`
  for (const item of FALLBACK_SECTIONS) {
    if (withSlash.startsWith(item.prefix)) {
      return locale === 'cn' ? item.cn : item.en
    }
  }
  return undefined
}

export function resolveDocSectionContext(
  currentPath: string,
  fullNavigation: ContentNavigationItem[] | undefined,
  locale: string,
  legacyDocPath?: string,
  pageTitle?: string
): DocSectionContext {
  const target = normalizeRoutePath(currentPath)
  let matchedAncestors: string[] | undefined
  let matchedTopNode: ContentNavigationItem | undefined

  const findInTree = (
    items: ContentNavigationItem[],
    ancestors: string[],
    topNode?: ContentNavigationItem
  ): boolean => {
    for (const item of items) {
      const currentTop = topNode ?? item
      if (item.path && normalizeRoutePath(item.path) === target) {
        matchedAncestors = ancestors
        matchedTopNode = currentTop
        return true
      }
      if (item.children?.length) {
        const nextAncestors = item.title ? [...ancestors, item.title] : ancestors
        if (findInTree(item.children, nextAncestors, currentTop)) {
          return true
        }
      }
    }
    return false
  }

  if (fullNavigation?.length) {
    findInTree(fullNavigation, [])
  }

  if (!matchedAncestors) {
    const fallback = resolveFallbackSection(legacyDocPath ?? currentPath, locale)
    return {
      topSection: fallback,
      parentSection: undefined,
      hasSectionTitleConflict: false
    }
  }

  const topSection = normalizeSectionLabel(matchedAncestors[0])
  const parentSection = matchedAncestors.length > 1
    ? normalizeSectionLabel(matchedAncestors[matchedAncestors.length - 1])
    : undefined

  // Detect duplicate titles inside the same top-level section (e.g. "使用示例" under 抽取模型 / 重排模型)
  let hasSectionTitleConflict = false
  if (matchedTopNode && pageTitle) {
    const titleKey = normalizeCompareKey(pageTitle)
    let matches = 0
    const countMatches = (nodes: ContentNavigationItem[]) => {
      for (const node of nodes) {
        if (node.path && node.page !== false && normalizeCompareKey(node.title) === titleKey) {
          matches += 1
        }
        if (node.children?.length) {
          countMatches(node.children)
        }
      }
    }
    countMatches(matchedTopNode.children ?? [])
    hasSectionTitleConflict = matches > 1
  }

  return {
    topSection,
    parentSection,
    hasSectionTitleConflict
  }
}

export function formatDocTitle(options: FormatDocTitleOptions): string {
  const siteName = getSiteName(options.locale)
  const explicitSeoTitle = options.seoTitle?.trim()
  if (explicitSeoTitle) {
    if (
      explicitSeoTitle.includes('|')
      || explicitSeoTitle.includes('｜')
      || explicitSeoTitle.includes(siteName)
    ) {
      return explicitSeoTitle
    }
    return `${explicitSeoTitle} | ${siteName}`
  }

  const title = options.title?.trim()
  const topSection = normalizeSectionLabel(options.section)
  const subSection = normalizeSectionLabel(options.subSection)

  if (!title) {
    return topSection ? `${topSection} | ${siteName}` : siteName
  }

  const titleKey = normalizeCompareKey(title)
  const siteKey = normalizeCompareKey(siteName)

  // Avoid "MemOS 文档 - 开源项目 | MemOS 文档"
  if (titleKey === siteKey || titleKey === 'memosdocumentation') {
    if (topSection && normalizeCompareKey(topSection) !== titleKey) {
      return `${topSection} | ${siteName}`
    }
    return siteName
  }

  // Pick section label: prefer subSection when there is a title collision inside topSection
  let chosenSection = options.hasSectionTitleConflict && subSection ? subSection : topSection
  if (chosenSection && normalizeCompareKey(chosenSection) === titleKey) {
    chosenSection = chosenSection === subSection ? topSection : undefined
  }
  if (chosenSection && normalizeCompareKey(chosenSection) === titleKey) {
    chosenSection = undefined
  }

  if (chosenSection) {
    return `${title} - ${chosenSection} | ${siteName}`
  }
  return `${title} | ${siteName}`
}

export function plainDocDescription(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined

  const text = value
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/[*`]+/g, '')
    .replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '')
    .replace(/\s+/g, ' ')
    .trim()
  return text || undefined
}

export function isUsableAutoDescription(text: string | undefined, locale = 'cn'): boolean {
  if (!text) return false
  // Filter out lead-in sentences ending with a colon (e.g. "如果你正在使用：")
  if (/[:：]$/.test(text)) return false
  // Filter out placeholders or work-in-progress banners
  if (/^(待补充|暂缺|正在开发中|Coming soon|TODO|TBD|Under development)\b/i.test(text)) return false
  // Filter out bare example or dialog lines
  if (/^(示例\s*[:：]|Example\s*[:：]|用户问\s*[:：]|User asks\s*[:：]|接口路径\s*[:：]?)/i.test(text)) return false
  // Filter out overly short fragments
  const isCjk = locale === 'cn' || /[\u4E00-\u9FFF]/.test(text)
  const minLength = isCjk ? 12 : 25
  if (text.length < minLength) return false
  return true
}

function inlineText(node: unknown): string {
  if (typeof node === 'string') return node
  if (!Array.isArray(node)) return ''
  if (node[0] === 'br') return ' '
  if (['p', 'a', 'strong', 'em', 'del', 'span', 'code'].includes(node[0])) {
    return node.slice(2).map(inlineText).join('')
  }
  return ''
}

export function firstDocParagraph(nodes: unknown, locale = 'cn'): string | undefined {
  if (!Array.isArray(nodes)) return undefined
  for (const node of nodes) {
    if (!Array.isArray(node) || node[0] !== 'p') continue
    const text = plainDocDescription(inlineText(node))
    if (isUsableAutoDescription(text, locale)) return text
  }
  return undefined
}

export function conciseDocDescription(text: string | undefined, locale?: string): string | undefined {
  if (!text) return undefined
  const isCjk = locale ? locale === 'cn' : /[\u4E00-\u9FFF]/.test(text)
  const maxLength = isCjk ? 140 : 180
  if (text.length <= maxLength) return text

  const prefix = text.slice(0, maxLength)
  const sentenceEnd = [...prefix.matchAll(/[。！？]|[.!?](?=\s|$)/g)].at(-1)
  const minSentenceEnd = isCjk ? 24 : 35
  if (sentenceEnd?.index !== undefined && sentenceEnd.index >= minSentenceEnd) {
    return prefix.slice(0, sentenceEnd.index + 1)
  }

  if (isCjk) {
    const clauseEnd = [...prefix.matchAll(/[；，]/g)].at(-1)
    if (clauseEnd?.index !== undefined && clauseEnd.index >= 40) {
      return `${prefix.slice(0, clauseEnd.index)}。`
    }
    return `${prefix.trimEnd()}…`
  }

  // Prefer breaking at an English clause separator before hard ellipsis truncation.
  const enClauseEnd = [...prefix.matchAll(/[,;—–](?=\s)/g)].at(-1)
  if (enClauseEnd?.index !== undefined && enClauseEnd.index >= 90) {
    return `${prefix.slice(0, enClauseEnd.index).trimEnd()}.`
  }

  const boundary = prefix.lastIndexOf(' ')
  return `${prefix.slice(0, boundary >= 130 ? boundary : prefix.length).trimEnd()}…`
}

export function buildDocDescription(options: BuildDocDescriptionOptions): string | undefined {
  const explicitSeo = plainDocDescription(options.seoDescription)
  if (explicitSeo) return explicitSeo

  const frontmatterDesc = plainDocDescription(options.desc)
  const frontmatterLead = plainDocDescription(options.lead)
  const apiDescription = plainDocDescription(options.apiDescription)
  const autoDescCandidate = plainDocDescription(options.autoDescription)
  const usableAutoDesc = isUsableAutoDescription(autoDescCandidate, options.locale)
    ? autoDescCandidate
    : undefined
  const bodyParagraph = firstDocParagraph(options.bodyNodes, options.locale)

  const chosen = frontmatterDesc
    || frontmatterLead
    || apiDescription
    || usableAutoDesc
    || bodyParagraph

  if (chosen) {
    return conciseDocDescription(chosen, options.locale)
  }

  const title = options.title?.trim()
  if (!title) return undefined
  if (options.locale === 'cn') {
    return options.section
      ? `查阅 MemOS 文档「${options.section} - ${title}」的使用说明与接口参考。`
      : `查阅 MemOS 文档「${title}」的使用说明与参考信息。`
  }
  return options.section
    ? `Read the MemOS documentation for ${title} in ${options.section}.`
    : `Read the MemOS documentation for ${title}.`
}
