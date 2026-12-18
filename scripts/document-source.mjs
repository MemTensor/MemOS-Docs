import { load } from 'js-yaml';

export function splitDocument(raw) {
  const header = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  return header
    ? { data: load(header[1]) ?? {}, body: raw.slice(header[0].length) }
    : { data: {}, body: raw };
}
