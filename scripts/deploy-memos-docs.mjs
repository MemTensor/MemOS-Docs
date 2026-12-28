import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { memosDocsDirectories, memosDocsOutput, memosDocsPrefix } from '../shared/docs-routing.mjs'

const environment = process.argv[2]
if (!['prod', 'pre'].includes(environment)) {
  throw new Error('Usage: pnpm run deploy:memos <prod|pre> [--dry-run]')
}
const dryRun = process.argv.slice(3).includes('--dry-run')
const bucket = process.env[environment === 'prod' ? 'MEMOS_DOCS_OSS_BUCKET_PROD' : 'MEMOS_DOCS_OSS_BUCKET_PRE']
if (!bucket || !/^[a-z0-9][a-z0-9-]+[a-z0-9]$/.test(bucket)) {
  throw new Error(`Configure the OSS bucket name for ${environment}`)
}

const release = JSON.parse(readFileSync(join(memosDocsOutput, 'release.json'), 'utf8'))
if (release.environment !== environment) {
  throw new Error(`Expected a ${environment} build, found ${release.environment}`)
}

const publicDir = join(memosDocsOutput, 'public')
for (const prefix of Object.values(memosDocsDirectories)) {
  if (!existsSync(join(publicDir, prefix, 'index.html'))) throw new Error(`Missing /${prefix}/index.html`)
}

const args = ['sync', join(publicDir, memosDocsPrefix) + '/', `oss://${bucket}/${memosDocsPrefix}/`]
if (dryRun) {
  console.log(args.join(' '))
} else {
  execFileSync(process.env.OSSUTIL_BIN || 'ossutil', args, { stdio: 'inherit' })
}

execFileSync(process.execPath, ['scripts/set-oss-content-types.mjs'], {
  stdio: 'inherit',
  env: { ...process.env, NUXT_DOCS_TARGET: 'memos', OSS_BUCKET: bucket, OSS_PREFIX: '', LLMS_ONLY: '0', DRY_RUN: dryRun ? '1' : '0' }
})
