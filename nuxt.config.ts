import { fileURLToPath } from 'node:url'
import yaml from '@rollup/plugin-yaml'
import type { NuxtConfig } from '@nuxt/schema'
import { addTemplate } from 'nuxt/kit'
import pkg from './package.json'
import { getCnRoutes, getCnApiReferenceRoutes, getMemosDocPages } from './scripts/extract-routes.mjs'
import { getMemosDocAnchorTranslations } from './scripts/memos-doc-anchors.mjs'
import { getMemosSitemapRoutes } from './server/utils/llms-core.mjs'
import { legacyDocsOrigin, localizeMemosDashboardLinks, localizeMemosExampleFileLinks, memosDashboardOrigin, memosDocPath, memosDocsOrigins, memosDocsOutput, memosDocsPrefix, memosProductOrigin } from './shared/docs-routing.mjs'

const cnRoutes = getCnRoutes()
const cnApiRoutes = getCnApiReferenceRoutes()
// Get locale from command line arguments or environment variable
const env = process.env.NUXT_ENV_CONFIG || 'prod'
const homeDomain = memosProductOrigin(env)
const dashboardUrl = process.env.NUXT_PUBLIC_DASHBOARD_URL || memosDashboardOrigin(env)

const envConfig = await import(`./envConfig/config.${env}.ts`).then(m => m.default).catch(() => {
  return {
    env: 'prod',
    enDomain: 'https://memos-docs.openmem.net'
  }
})

const docsIntegrated = process.env.NUXT_DOCS_TARGET === 'memos'
const docsCanonicalOrigin = docsIntegrated ? memosDocsOrigins.prod : legacyDocsOrigin
const preview = docsIntegrated && env === 'pre'
const legacyRoutes = ['/', '/cn', ...cnRoutes, ...cnApiRoutes]
const memosPublishedDocPages = docsIntegrated ? getMemosSitemapRoutes() : new Set<string>()
if (docsIntegrated) {
  // Both NebulaGraph articles are public through the memory overview pages.
  for (const locale of ['cn', 'en']) {
    memosPublishedDocPages.add(memosDocPath('/open_source/modules/memories/nebula_graph_db', locale))
  }
}
const prerenderRoutes = docsIntegrated
  ? [...new Set([...memosPublishedDocPages, ...legacyRoutes.map(path => memosDocPath(path))])]
  : legacyRoutes

const config: NuxtConfig = {
  app: {
    ...(docsIntegrated ? { buildAssetsDir: '/docs/_nuxt/' } : {}),
    head: {
      ...(preview ? { meta: [{ name: 'robots', content: 'noindex' }] } : {}),
      script: [
        { src: 'https://cdn.memtensor.com.cn/file/js-cookie-3.0.5.min.js', type: 'text/javascript', defer: true },
        ...(docsIntegrated ? [] : [{ src: 'https://cdn.memtensor.com.cn/file/locale.1.1.2.min.js', type: 'text/javascript', defer: true }]),
        {
          innerHTML: `(function(){try{var d=document,l=location,n='memos_attr',R='openmem.net';if(d.cookie.match(new RegExp('(?:^|;\\\\s*)'+n+'=([^;]*)')))return;var q=new URLSearchParams(l.search),s=q.get('utm_source')||'',m=q.get('utm_medium')||'',c=q.get('utm_campaign')||'',rh='';try{rh=d.referrer?new URL(d.referrer).hostname:''}catch(e){}var int=!rh||rh===l.hostname||rh===R||rh.endsWith('.'+R);if(!s){if(!int){s=rh;m=m||'referral'}else{s='(direct)';m=m||'(none)'}}var v=JSON.stringify({source:s,medium:m||'(not set)',campaign:c,referrer:(d.referrer||'').slice(0,300),landing_page:(l.origin+l.pathname).slice(0,300),ts:Date.now()});var dm=l.hostname.endsWith(R)?';domain=.'+R:'';d.cookie=n+'='+encodeURIComponent(v)+';path=/;max-age=7776000'+dm+';SameSite=Lax'}catch(e){}})();`,
          type: 'text/javascript'
        },
        {
          innerHTML: `(function(){var h=location.hostname;if(h.indexOf('-pre.')!==-1||h.indexOf('-gray.')!==-1||h==='localhost')return;(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","wfn83tdrco");window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments);};window.gtag('js',new Date());window.gtag('config','G-7J1J9RW0T1',{page_location:location.origin+(location.pathname.replace(/\\/$/,'')||'/')+location.search});var s=document.createElement('script');s.async=1;s.src='https://www.googletagmanager.com/gtag/js?id=G-7J1J9RW0T1';document.head.appendChild(s);})();`,
          type: 'text/javascript'
        }
      ]
    }
  },

  modules: [
    '@nuxt/eslint',
    '@nuxt/image',
    '@nuxt/ui-pro',
    '@nuxt/content',
    '@nuxtjs/i18n',
    function mountMemosDocs(_options, nuxt) {
      addTemplate({
        filename: 'memos-doc-pages.mjs',
        getContents: async () => {
          const pages = docsIntegrated ? getMemosDocPages() : new Set<string>()
          const publishedPages = new Set([...memosPublishedDocPages].filter(path => pages.has(path)))
          const anchorTranslations = docsIntegrated ? await getMemosDocAnchorTranslations(publishedPages) : []
          return [
            `export const memosDocPages = new Set(${JSON.stringify([...pages])})`,
            `export const memosPublishedDocPages = new Set(${JSON.stringify([...publishedPages])})`,
            `export const memosDocAnchorTranslations = new Map(${JSON.stringify(anchorTranslations)}.map(([path, entries]) => [path, new Map(entries)]))`
          ].join('\n')
        },
        write: true
      })
      if (!docsIntegrated) return

      // i18n registers its pages hook in modules:done.
      nuxt.hook('modules:done', () => {
        nuxt.hook('pages:resolved', (pages) => {
          for (const page of pages) {
            page.path = `/${memosDocsPrefix}${page.path}`
          }
        })
      })
    }
  ],

  runtimeConfig: {
    public: {
      ...envConfig,
      dashboardUrl,
      docsIntegrated,
      docsCanonicalOrigin,
      homeDomain,
      version: pkg.version,
      apiBase: 'https://apigw.memtensor.cn'
    }
  },

  i18n: {
    locales: [
      {
        code: 'cn',
        iso: 'zh-CN',
        name: '中文'
      },
      {
        code: 'en',
        iso: 'en-US',
        name: 'English'
      }
    ],
    defaultLocale: docsIntegrated ? 'cn' : 'en',
    ...(docsIntegrated ? { trailingSlash: true } : {}),
    // locale prefix added for every locale except default
    strategy: 'prefix_except_default',
    vueI18n: './i18n.config.ts',
    detectBrowserLanguage: false,
    pages: undefined
  },

  devtools: {
    enabled: process.env.NUXT_DEVTOOLS === 'true'
  },

  // 本机开发时同时监听 IPv4，避免仅绑定 ::1 导致浏览器走 127.0.0.1 时「打不开」
  devServer: {
    host: '0.0.0.0',
    port: 3000
  },

  vite: {
    plugins: [
      yaml(),
      ...(docsIntegrated ? [{
        name: 'memos-docs-content-dump-path',
        enforce: 'pre' as const,
        transform(code: string, id: string) {
          if (!id.endsWith('/@nuxt/content/dist/runtime/internal/api.js')) return
          // Nuxt Content requests its static search database from the domain root by default.
          return {
            code: code.replace('await $fetch(url, fetchOptions)', 'await $fetch(import.meta.dev ? url : "/docs" + url, fetchOptions)'),
            map: null
          }
        }
      }] : [])
    ],
    optimizeDeps: {
      include: ['debug']
    }
  },

  ssr: true,

  css: ['~/assets/css/main.css'],

  ui: {
    fonts: false,
    colorMode: true
  },

  colorMode: {
    preference: 'light',
    fallback: 'light',
    storage: 'cookie',
    storageKey: 'memos-docs-color-mode'
  },

  hooks: {
    'content:file:beforeParse'({ file, collection }) {
      if (file.extension === '.md') {
        file.body = localizeMemosExampleFileLinks(file.body, homeDomain)
      }
      if (collection.name === 'dashboardApi') {
        file.body = localizeMemosDashboardLinks(file.body, dashboardUrl)
      }
    }
  },

  content: {
    build: {
      markdown: {
        remarkPlugins: {
          [fileURLToPath(new URL('./scripts/remark-dashboard-links.mjs', import.meta.url))]: {
            options: { dashboardUrl }
          }
        },
        highlight: {
          langs: ['bash', 'shell', 'ts', 'typescript', 'diff', 'vue', 'json', 'yml', 'css', 'mdc', 'python', 'py', 'mermaid', 'markdown', 'md'],
          // 与 @nuxt/content 解析器一致；显式指定避免仅传 langs 时落到偏淡的默认主题
          theme: {
            default: 'github-light-high-contrast',
            dark: 'github-dark-default'
          }
        }
      }
    }
  },

  future: {
    compatibilityVersion: 4
  },

  compatibilityDate: '2024-07-11',

  nitro: {
    // Keep the shared routing code inside the portable Nitro prerender bundle.
    externals: { inline: [fileURLToPath(new URL('./shared/docs-routing.mjs', import.meta.url))] },
    ...(docsIntegrated ? { output: { dir: memosDocsOutput } } : {}),
    prerender: {
      routes: prerenderRoutes,
      ...(docsIntegrated ? {
        ignore: [route => !/^\/docs(?:\/|$)/.test(route) && !route.startsWith('/__nuxt_content/')]
      } : {}),
      crawlLinks: true
    }
  },

  // routeRules: {
  //   '/': {
  //     redirect: '/open_source/home/overview'
  //   },
  //   '/cn': {
  //     redirect: '/cn/open_source/home/overview'
  //   }
  // },

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  },

  icon: {
    provider: 'iconify'
  },

  uiPro: {
    license: process.env.NUXT_UI_PRO_LICENSE
  }
}

export default defineNuxtConfig(config)
