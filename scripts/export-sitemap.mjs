import fs from 'node:fs'
import { join } from 'node:path'
import { generateSitemapXml } from '../server/utils/llms-core.mjs'
import { memosDocsDirectories, memosDocsOrigins } from '../shared/docs-routing.mjs'
import { integrated, preview, publicDir } from './docs-output.mjs'

if (integrated) {
  if (!preview) {
    const hasPage = route => fs.existsSync(join(publicDir, route, 'index.html'))
    for (const [locale, directory] of Object.entries(memosDocsDirectories)) {
      const sitemap = generateSitemapXml(memosDocsOrigins.prod, [locale], true, hasPage)
      fs.writeFileSync(join(publicDir, directory, 'sitemap.xml'), sitemap, 'utf8')
    }
  }
} else {
  fs.mkdirSync(publicDir, { recursive: true })
  fs.writeFileSync(join(publicDir, 'sitemap.xml'), generateSitemapXml(), 'utf8')
}
