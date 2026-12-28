export function plainDocDescription(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined

  const text = value
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/[*`]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return text || undefined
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

export function firstDocParagraph(nodes: unknown): string | undefined {
  if (!Array.isArray(nodes)) return undefined
  for (const node of nodes) {
    if (!Array.isArray(node) || node[0] !== 'p') continue
    const text = plainDocDescription(inlineText(node))
    if (text && text.length >= 15) return text
  }
}

export function conciseDocDescription(text: string | undefined): string | undefined {
  if (!text || text.length <= 180) return text

  const prefix = text.slice(0, 180)
  const sentenceEnd = [...prefix.matchAll(/[。！？]|[.!?](?=\s|$)/g)].at(-1)
  if (sentenceEnd?.index !== undefined && sentenceEnd.index >= 35) {
    return prefix.slice(0, sentenceEnd.index + 1)
  }
  const boundary = prefix.lastIndexOf(' ')
  return `${prefix.slice(0, boundary >= 140 ? boundary : prefix.length).trimEnd()}…`
}
