import path from 'node:path';
import type { NextConfig } from 'next';

/**
 * STATIC_EXPORT=1 — статическая сборка для GitHub Pages (папка out/).
 * BASE_PATH — префикс пути, например /abium-site для https://<org>.github.io/abium-site.
 * Без STATIC_EXPORT — standalone-сервер для Docker.
 */
const isStatic = process.env.STATIC_EXPORT === '1';
const basePath = process.env.BASE_PATH ?? '';

const nextConfig: NextConfig = {
  ...(isStatic
    ? { output: 'export', trailingSlash: true, images: { unoptimized: true } }
    : { output: 'standalone', outputFileTracingRoot: path.join(import.meta.dirname, '../../') }),
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  transpilePackages: ['@abium/api-client'],
  poweredByHeader: false,
};

export default nextConfig;
