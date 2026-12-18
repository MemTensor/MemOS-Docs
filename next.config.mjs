import { createMDX } from 'fumadocs-mdx/next';
import site from './site.json' with { type: 'json' };

/** @type {import('next').NextConfig} */
const config = {
  basePath: site.basePath,
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: { root: import.meta.dirname },
};

export default createMDX()(config);
