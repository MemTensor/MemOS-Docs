import { fileURLToPath } from 'node:url'
import { memosDocsOutput } from '../shared/docs-routing.mjs'

export const integrated = process.env.NUXT_DOCS_TARGET === 'memos'
export const preview = process.env.NUXT_ENV_CONFIG === 'pre'
const output = integrated ? memosDocsOutput : '.output'

export const publicDir = fileURLToPath(new URL(`../${output}/public/`, import.meta.url))
