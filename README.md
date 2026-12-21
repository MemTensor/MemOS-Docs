# MemOS Docs · Fumadocs

在仓库根目录运行以下命令，打开 [中文首页](http://127.0.0.1:3020/docs/) 或 [英文首页](http://127.0.0.1:3020/docs/en/)。

```sh
pnpm install --frozen-lockfile
pnpm run dev --hostname 127.0.0.1 --port 3020
```

中文和英文文档分别维护在 `content/cn/` 和 `content/en/`。导航读取各语言目录的 `settings.yml`，API 示例读取 `api_docs/snippets/`。OpenAPI 规范和更新日志也由 `content/` 提供。文档图片、图标和下载入口的源文件位于 `content/static/`，界面文案位于 `src/messages/`。

中文路径以 `/docs/` 开头，英文路径以 `/docs/en/` 开头。页面沿用现有 slug 和章节锚点。兼容的站内路径会在生成时转换，Markdown 正文和 API 规范继续由仓库原文件维护。

双语章节对应关系维护在 `content/document-anchor-translations.json`，相同锚点自动匹配。构建根据已发布页面的实际章节生成 `/docs/api/document-anchors.json`；调整中英文标题时同步维护显式对应关系。切换语言时保留 URL 查询参数，有对应锚点则定位到该章节。

修改源内容后，重新启动开发服务以更新 `.generated/` 和 `public/`。

未发布文档可在 Markdown Frontmatter 中设置 `published: false`。构建会从页面、导航、搜索、Sitemap 以及 AI 文档导出中排除这些文档。重新发布时移除该字段或设置为 `true`；下线已部署的文档时需同步清理旧静态页面、Markdown 文件及 CDN 缓存。

运行 `pnpm run build` 生成 `out/`，产物包含 HTML、双语搜索索引、逐页 Markdown、`llms.txt`、`llms-full.txt` 和两种语言的 sitemap。静态服务把整个 `out/` 挂载到 `/docs/`，页面、下载文件和 `_next` 资源使用同一个路径前缀。

预发流水线按以下命令构建。

```sh
pnpm install --frozen-lockfile
pnpm run build:pre
```

`build:pre` 使用 `.env.pre`，`build` 默认使用 `.env.prod`。两个文件配置各站点域名，构建也支持通过同名环境变量覆盖。页面跳转和导出的文档使用构建环境对应的站点地址。Canonical 指向正式规范页面；正式构建生成双语 Sitemap，预发页面带有 `noindex` 且不生成 Sitemap。

预发 Markdown、TXT 等非 HTML 静态文件的索引控制由 CDN 等托管层通过 `X-Robots-Tag: noindex` 响应头配置。

维护文档时统一填写最新的正式站点 URL，保留中英文路径、查询参数及章节锚点。构建会将文档、代码示例和 OpenAPI 描述中的站点 URL 转换成当前环境的地址。

文档可通过 Markdown Frontmatter 的 `seoTitle` 和 `seoDescription` 独立维护搜索标题与摘要，首页的 SEO 文案位于 `src/messages/`。博客统一由集团网站维护。

Open Graph 和 Twitter 分享信息默认复用页面 SEO 标题、摘要及对应语言的分享图。可通过 Frontmatter 或首页文案中的 `shareTitle`、`shareDescription`、`shareImage`、`shareImageAlt` 单独维护。

正式 Sitemap 的 `lastmod` 从 Git 中已提交的文档内容修改日期生成。API 参考按具体接口定义、引用的模型及示例判断，更新日志综合来源文件日期，首页使用文案对应字段的提交记录。未提交的内容变更、无法追溯的浅克隆边界和没有可靠历史的页面省略日期，因此无内容变化的重新构建不会刷新 `lastmod`。

历史博客路径保存在 `content/migrated-blogs.json`。构建生成 `.generated/blog-redirects.json` 和 `.generated/blog-redirects.edgescript.txt`，按当前环境映射到集团官网对应语言的博客。发布时将 EdgeScript 规则放在对应 MemOS 域名的通用路径重定向及尾斜杠规则之前，保留原查询参数，并确认旧页面和 Markdown 下载地址返回 HTTP 301。部署时同步清理静态存储中的旧博客文件。

历史文档路径沿用 `scripts/prepare-content.mjs` 中的映射，构建生成 `.generated/document-redirects.json` 和 `.generated/document-redirects.edgescript.txt`。该规则覆盖中英文历史路径及 Markdown 下载地址，缺少译文时沿用站内链接的语言回退方式。发布时同样将规则放在通用路径重定向及尾斜杠规则之前，并验证实际 HTTP 301。

中英文 AI 文档索引的引导说明及快速接入示例位于 `content/llms/`。构建时根据导航配置和文档元数据生成索引及摘要，并同时导出两种语言的 `skill.md`、OpenAPI 规范和逐页 Markdown。
