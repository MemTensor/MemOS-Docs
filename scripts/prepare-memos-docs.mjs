import { cpSync, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { localizeMemosDashboardLinks, memosDocPath, memosDocsOrigins, memosDocsOutput, memosDocsDirectories } from '../shared/docs-routing.mjs'
import { dashboardUrl, homeDomain, preview, publicDir } from './docs-output.mjs'

const docs = join(publicDir, memosDocsDirectories.cn)
for (const asset of ['assets', 'icon.svg', '__nuxt_content']) {
  const source = join(publicDir, asset)
  if (existsSync(source)) renameSync(source, join(docs, asset))
}

const skillSource = readFileSync(join(publicDir, 'skill.md'), 'utf8')
const skill = localizeMemosDashboardLinks(skillSource, dashboardUrl)
  .replace(/https:\/\/memos-docs\.openmem\.net(?=[/?#\s)]|$)[^\s)]*/g, href =>
    homeDomain + memosDocPath(href))
writeFileSync(join(docs, 'skill.md'), skill, 'utf8')
cpSync(join(docs, 'skill.md'), join(publicDir, memosDocsDirectories.en, 'skill.md'))

for (const prefix of Object.values(memosDocsDirectories)) {
  const html = readFileSync(join(publicDir, prefix, 'index.html'), 'utf8')
  if (!html.includes(`${memosDocsOrigins.prod}/${prefix}/`) || preview !== html.includes('name="robots" content="noindex"')) {
    throw new Error(`Unexpected canonical or indexing settings for /${prefix}/`)
  }
}
if (!existsSync(join(docs, '__nuxt_content/docs/sql_dump.txt'))) {
  throw new Error('Missing the documentation search database')
}
writeFileSync(join(memosDocsOutput, 'release.json'), JSON.stringify({ environment: preview ? 'pre' : 'prod' }) + '\n')
