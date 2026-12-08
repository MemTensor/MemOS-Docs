# MemOS Docs 

This repository contains the documentation website for MemOS project.

## Project Structure

```
MemOS-Docs/
├── app/                    # Main application code
│   ├── components/        # Vue components
│   ├── composables/       # Vue composables
│   ├── pages/            # Vue pages and routing
│   └── assets/           # Static assets like CSS
├── content/              # Documentation content
│   ├── en/              # English documentation
│   ├── cn/              # Chinese documentation
│   └── api.json         # OpenAPI Documentation
├── public/              # Public static assets
│   └── assets/         # Images and other media
├── envConfig/          # Environment configurations
│   ├── config.dev.ts   # Development config
│   ├── config.pre.ts   # Pre-production config
│   └── config.prod.ts  # Production config
├── i18n/               # Internationalization
│   └── locales/       # Translation files
└── nuxt.config.ts     # Nuxt configuration
```

## Features

- 📝 Markdown-based documentation
- 🌐 Multi-language support (English & Chinese)
- 🔍 Full-text search
- 📱 Mobile-friendly responsive design
- ⚡️ Fast static site generation

## Setup

Make sure to install the dependencies:

```bash
pnpm install
```

## Development

Start the development server on `http://localhost:3000`:

```bash
pnpm dev
```

## Build

Build the documentation site:

```bash
# Build with default settings (en locale, dev environment)
pnpm run publish

# Build for specific environment
pnpm run publish --env=prod 
```

## Environment Configuration

The project supports different environments:

- `dev`: Development environment
- `pre`: Pre-production environment
- `prod`: Production environment

Configure environment-specific settings in `envConfig/config.[env].ts`.

## Writing Documentation

Documentation is written in Markdown format and organized by language:

- English docs: `content/en/`
- Chinese docs: `content/cn/`

Navigation structure is defined in `content/[lang]/settings.yml`.

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## Publishing docs on the MemOS site

The existing `pnpm run publish` command builds the original documentation host in
`.output/public`. Keep its current deployment task and URLs. The MemOS build
uses the same sources and generates an independent artifact.

| Environment | Build | Chinese | English |
| --- | --- | --- | --- |
| Preview | `pnpm run generate:memos:pre` | `https://memos-pre.memtensor.com/docs/` | `https://memos-pre.memtensor.com/docs/en/` |
| Production | `pnpm run generate:memos` | `https://memos.memtensor.com/docs/` | `https://memos.memtensor.com/docs/en/` |

Add a build task using the appropriate command, then pass `.output-memos` to
the new deployment task. Set `MEMOS_DOCS_OSS_BUCKET_PRE` or
`MEMOS_DOCS_OSS_BUCKET_PROD` to the corresponding **product site** bucket name.
The deployment runner uses its existing OSS credentials and ossutil 2.x.

```sh
pnpm run deploy:memos pre --dry-run
pnpm run deploy:memos pre
# After preview acceptance, run with the production artifact and bucket:
pnpm run deploy:memos prod
```

The deployment task syncs `docs/`, including the English files under `docs/en/`,
and applies MIME types after upload. Configure the Landing deployment to preserve
`docs/` during cleanup. For a Flow OSS upload step, set the source directory to
`./.output-memos/public/docs` and the bucket directory to `docs`.

The OSS website must serve each subdirectory's `index.html`, including
for direct visits to deep links. Keep the two environments on their respective
buckets.

Before enabling the new links in Landing, check both language home pages, a
deep link with query and fragment, language switching, search, an API page, and
Markdown/text responses. Preview HTML carries `noindex` and has no sitemap.
Set the preview domain's CDN or gateway response header to
`X-Robots-Tag: noindex` and verify it on actual TXT and Markdown responses.
Landing's production root `robots.txt` declares `/docs/sitemap.xml` and
`/docs/en/sitemap.xml`. Both sitemaps include reciprocal language links for
pages with a published counterpart. The old document host continues to publish
its existing URLs.
