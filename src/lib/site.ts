import { defineI18n } from 'fumadocs-core/i18n';
import site from '../../site.json';
import routeFiles from '../../.generated/routes.json';
import redirects from '../../.generated/redirects.json';
import { createDocumentPaths, localPath } from '../../scripts/document-paths.mjs';

export const { basePath, publishedOrigin, links } = site;
export const i18n = defineI18n({
  defaultLanguage: 'cn',
  languages: ['cn', 'en'],
  hideLocale: 'default-locale',
  parser: 'dir',
  fallbackLanguage: null,
});
export type Locale = typeof i18n.languages[number];
export { localPath };
export const { hasDoc, contentLink, contentImage } = createDocumentPaths({
  routes: routeFiles, redirects, basePath,
});
