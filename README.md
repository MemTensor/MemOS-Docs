# MemOS Docs · Fumadocs

在仓库根目录运行以下命令，打开 [中文首页](http://127.0.0.1:3020/docs/) 或 [英文首页](http://127.0.0.1:3020/docs/en/)。

```sh
pnpm install --frozen-lockfile
pnpm run dev --hostname 127.0.0.1 --port 3020
```

中文和英文文档分别维护在 `content/cn/` 和 `content/en/`。导航读取各语言目录的 `settings.yml`，API 示例读取 `api_docs/snippets/`。OpenAPI 规范和更新日志也由 `content/` 提供。文档图片、图标和下载入口的源文件位于 `content/static/`，界面文案位于 `src/messages/`。

中文路径以 `/docs/` 开头，英文路径以 `/docs/en/` 开头。页面沿用现有 slug 和章节锚点。兼容的站内路径会在生成时转换，Markdown 正文和 API 规范继续由仓库原文件维护。

修改源内容后，重新启动开发服务以更新 `.generated/` 和 `public/`。

运行 `pnpm run build` 生成 `out/`，产物包含 HTML、双语搜索索引、逐页 Markdown、`llms.txt`、`llms-full.txt` 和两种语言的 sitemap。静态服务把整个 `out/` 挂载到 `/docs/`，页面、下载文件和 `_next` 资源使用同一个路径前缀。

预发流水线按以下命令构建。

```sh
pnpm install --frozen-lockfile
pnpm run build:pre
```

`build:pre` 使用 `.env.pre`，`build` 默认使用 `.env.prod`。两个文件配置各站点域名，构建也支持通过同名环境变量覆盖。页面跳转和导出的文档使用构建环境对应的站点地址；Canonical 和 Sitemap 使用正式文档域名。

维护文档时统一填写最新的正式站点 URL，保留中英文路径、查询参数及章节锚点。构建会将文档、代码示例和 OpenAPI 描述中的站点 URL 转换成当前环境的地址。
