import path from 'path'
import { existsSync } from 'fs'
import { writeStaticLlmsFiles, countNavEntries } from '../server/utils/llms-core.mjs'

import { integrated, publicDir } from './docs-output.mjs'

if (!existsSync(publicDir)) {
  console.error('❌ LLMs export failed: .output/public does not exist. Run nuxt generate first.')
  process.exit(1)
}

const files = integrated
  ? writeStaticLlmsFiles(path.join(publicDir, 'en/docs'), ['en'], true)
  : writeStaticLlmsFiles(publicDir)

// The root files cover both languages; /cn/ contains Chinese documentation only.
writeStaticLlmsFiles(path.join(publicDir, integrated ? 'docs' : 'cn'), ['cn'], integrated)

console.log(`📋 Exported ${files.length} LLMs files: ${files.join(', ')} (plus Chinese versions)`)
console.log(`   EN nav entries: ${countNavEntries('en')}`)
console.log(`   CN nav entries: ${countNavEntries('cn')}`)
