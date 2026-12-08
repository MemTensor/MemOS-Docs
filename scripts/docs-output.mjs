import { fileURLToPath } from 'node:url'
import { memosDashboardOrigin, memosDocsOutput, memosProductOrigin } from '../shared/docs-routing.mjs'

export const integrated = process.env.NUXT_DOCS_TARGET === 'memos'
export const preview = process.env.NUXT_ENV_CONFIG === 'pre'
export const homeDomain = memosProductOrigin(process.env.NUXT_ENV_CONFIG)
export const dashboardUrl = process.env.NUXT_PUBLIC_DASHBOARD_URL || memosDashboardOrigin(process.env.NUXT_ENV_CONFIG)
const output = integrated ? memosDocsOutput : '.output'

export const publicDir = fileURLToPath(new URL(`../${output}/public/`, import.meta.url))
