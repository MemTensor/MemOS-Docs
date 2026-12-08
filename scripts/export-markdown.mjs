import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'fs'
import { dirname, join, relative } from 'path'
import { fileURLToPath } from 'url'
import { dashboardUrl, homeDomain, integrated, publicDir } from './docs-output.mjs'
import { getMemosDocPages } from './extract-routes.mjs'
import { localizeMemosDashboardLinks, localizeMemosExportLinks, localizeMemosMarkdownLinks, memosDocPath, memosDocsDirectories } from '../shared/docs-routing.mjs'
import { renderOpenApiMarkdown, renderOpenApiMdFromSource, stripNuxtComponents } from '../server/utils/llms-core.mjs'

const docPages = integrated ? getMemosDocPages() : undefined

function markdownBody(text, locale) {
  const index = integrated ? memosDocPath('/llms.txt', locale) : '/llms.txt'
  const markdown = localizeMemosDashboardLinks(text, dashboardUrl)
  const body = integrated
    ? localizeMemosExportLinks(markdown, locale, { homeDomain, docPages })
    : localizeMemosMarkdownLinks(markdown, locale, { docsIntegrated: false, homeDomain })
  return `> For the complete documentation index, see [llms.txt](${index})\n\n${body}`
}

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const repoRoot = join(__dirname, '..')
const cnDir = join(publicDir, integrated ? memosDocsDirectories.cn : 'cn')
const enDir = integrated ? join(publicDir, memosDocsDirectories.en) : publicDir

const locales = [
  {
    sourceDir: join(repoRoot, 'content', 'cn'),
    locale: 'cn',
    outputDir: cnDir,
    dashboardApiSpecPath: join(repoRoot, 'content', 'cn', 'api_docs', 'api.json')
  },
  {
    sourceDir: join(repoRoot, 'content', 'en'),
    locale: 'en',
    outputDir: enDir,
    dashboardApiSpecPath: join(repoRoot, 'content', 'en', 'api_docs', 'api.json')
  }
]

function copyMarkdownFiles(sourceDir, outputDir, dashboardApiSpec, locale, currentDir = sourceDir) {
  let count = 0
  let apiGenerated = 0

  for (const item of readdirSync(currentDir)) {
    const sourcePath = join(currentDir, item)
    const stats = statSync(sourcePath)

    if (stats.isDirectory()) {
      const nested = copyMarkdownFiles(sourceDir, outputDir, dashboardApiSpec, locale, sourcePath)
      count += nested.count
      apiGenerated += nested.apiGenerated
      continue
    }

    if (!stats.isFile() || !item.endsWith('.md')) continue

    const outputPath = join(outputDir, relative(sourceDir, sourcePath))
    mkdirSync(dirname(outputPath), { recursive: true })

    const raw = readFileSync(sourcePath, 'utf8')
    const generated = renderOpenApiMdFromSource(raw, dashboardApiSpec)
    if (generated) {
      writeFileSync(outputPath, markdownBody(generated, locale), 'utf8')
      apiGenerated += 1
    } else {
      writeFileSync(outputPath, markdownBody(stripNuxtComponents(raw), locale), 'utf8')
    }
    count += 1
  }

  return { count, apiGenerated }
}

if (!existsSync(publicDir)) {
  console.error('❌ Markdown export failed: .output/public does not exist. Run nuxt generate first.')
  process.exit(1)
}

// Generate .md for /api-reference/* pages (Product API from content/api.json)
function exportApiReferenceMarkdown(outputDir, locale) {
  const specPath = join(repoRoot, 'content', 'api.json')
  if (!existsSync(specPath)) return 0
  const spec = JSON.parse(readFileSync(specPath, 'utf8'))
  if (!spec?.paths) return 0

  let count = 0
  for (const [apiPath, methods] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(methods)) {
      if (!['get', 'post', 'put', 'delete', 'patch'].includes(method)) continue
      if (!operation.summary) continue
      const slug = operation.summary.split(' ').map(p => p.toLowerCase()).join('-')
      const outputPath = join(outputDir, 'api-reference', slug + '.md')
      mkdirSync(dirname(outputPath), { recursive: true })
      const md = renderOpenApiMarkdown(operation.summary, method, apiPath, operation, spec)
      writeFileSync(outputPath, markdownBody(md, locale), 'utf8')
      count++
    }
  }
  return count
}

const apiRefCount = exportApiReferenceMarkdown(enDir, 'en')
  + (integrated ? exportApiReferenceMarkdown(cnDir, 'cn') : 0)

let total = 0
let apiGenerated = 0
for (const { sourceDir, outputDir, dashboardApiSpecPath, locale } of locales) {
  if (!existsSync(sourceDir)) continue
  const dashboardApiSpec = existsSync(dashboardApiSpecPath)
    ? JSON.parse(readFileSync(dashboardApiSpecPath, 'utf8'))
    : null
  const result = copyMarkdownFiles(sourceDir, outputDir, dashboardApiSpec, locale)
  total += result.count
  apiGenerated += result.apiGenerated
}

// Export api.json spec files at their documented URLs.
const specFiles = [
  { src: join(repoRoot, 'content', 'cn', 'api_docs', 'api.json'), dest: join(cnDir, 'api_docs', 'api.json') },
  { src: join(repoRoot, 'content', 'en', 'api_docs', 'api.json'), dest: join(enDir, 'api_docs', 'api.json') },
  { src: join(repoRoot, 'content', 'api.json'), dest: join(enDir, 'api.json') }
]
if (integrated) {
  specFiles.push({ src: join(repoRoot, 'content', 'api.json'), dest: join(cnDir, 'api.json') })
}
let specsCopied = 0
for (const { src, dest } of specFiles) {
  if (existsSync(src)) {
    mkdirSync(dirname(dest), { recursive: true })
    const spec = localizeMemosDashboardLinks(readFileSync(src, 'utf8'), dashboardUrl)
    writeFileSync(dest, spec, 'utf8')
    specsCopied++
  }
}

console.log(`📄 Exported ${total} Markdown files to ${publicDir} (${apiGenerated} OpenAPI pages expanded, ${apiRefCount} API Reference pages generated, ${specsCopied} spec files copied)`)
