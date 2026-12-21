import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

function readEnvironment(environment) {
  return parseEnv(readFileSync(new URL(`../.env.${environment}`, import.meta.url), 'utf8'));
}

function origin(value, name) {
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol) || url.href !== url.origin + '/') {
    throw new Error(`${name} must be an HTTP(S) origin`);
  }
  return url.origin;
}

const variables = {
  memos: 'MEMOS_SITE_ORIGIN',
  dashboard: 'MEMOS_DASHBOARD_ORIGIN',
  memmy: 'MEMMY_SITE_ORIGIN',
  memtensor: 'MEMTENSOR_SITE_ORIGIN',
  playground: 'MEMOS_PLAYGROUND_ORIGIN',
};

function readOrigins(env) {
  return Object.fromEntries(Object.entries(variables).map(([site, name]) => [site, origin(env[name], name)]));
}

const requested = process.env.SITE_ENV ?? process.env.NUXT_ENV_CONFIG ?? 'prod';
const environment = requested === 'dev' ? 'pre' : requested;
if (environment !== 'prod' && environment !== 'pre') throw new Error(`Unsupported site environment: ${requested}`);

const production = readEnvironment('prod');
const preview = readEnvironment('pre');
const productionOrigins = readOrigins(production);
const previewOrigins = readOrigins(preview);
const origins = readOrigins({ ...(environment === 'prod' ? production : preview), ...process.env });
const publishedOrigin = environment === 'prod' ? origins.memos : productionOrigins.memos;

export const siteEnvironment = { environment, origins, publishedOrigin };

// Documents use the production URLs so authors can open the links directly.
// Both configured environments resolve to the selected origin during generation.
const replacements = new Map();
for (const site of Object.keys(variables)) {
  for (const source of [productionOrigins[site], previewOrigins[site]]) {
    replacements.set(new URL(source).host, origins[site]);
  }
}
const hosts = [...replacements.keys()].map(host => host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const siteUrlPattern = new RegExp(`https?://(${hosts.join('|')})(?=$|[/?#\\s"'\\x60<>)\\]\\\\])`, 'gi');

export function localizeSiteLinks(text) {
  return text.replace(siteUrlPattern, (_, host) => replacements.get(host.toLowerCase()));
}
