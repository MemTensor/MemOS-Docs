import path from 'path'
import { existsSync } from 'fs'
import { writeStaticLlmsFiles, countNavEntries } from '../server/utils/llms-core.mjs'

import { dashboardUrl, homeDomain, integrated, publicDir } from './docs-output.mjs'
import { getMemosDocPages } from './extract-routes.mjs'
import { memosDocsDirectories } from '../shared/docs-routing.mjs'

if (!existsSync(publicDir)) {
  console.error('❌ LLMs export failed: .output/public does not exist. Run nuxt generate first.')
  process.exit(1)
}

const docPages = integrated ? getMemosDocPages() : undefined
const files = integrated
  ? writeStaticLlmsFiles(path.join(publicDir, memosDocsDirectories.en), ['en'], true, homeDomain, dashboardUrl, docPages)
  : writeStaticLlmsFiles(publicDir, ['en', 'cn'], false, homeDomain, dashboardUrl)

// The legacy root files cover both languages.
writeStaticLlmsFiles(path.join(publicDir, integrated ? memosDocsDirectories.cn : 'cn'), ['cn'], integrated, homeDomain, dashboardUrl, docPages)

console.log(`📋 Exported ${files.length} LLMs files: ${files.join(', ')} (plus Chinese versions)`)
console.log(`   EN nav entries: ${countNavEntries('en')}`)
console.log(`   CN nav entries: ${countNavEntries('cn')}`)
