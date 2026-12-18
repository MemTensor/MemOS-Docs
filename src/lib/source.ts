import { docs } from 'collections/server';
import { loader } from 'fumadocs-core/source';
import { i18n } from './site';

export const source = loader({
  baseUrl: '/',
  i18n,
  source: docs.toFumadocsSource(),
});
