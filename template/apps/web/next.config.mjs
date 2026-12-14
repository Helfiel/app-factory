import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Self-contained server bundle for the Docker image (infra/Dockerfile).
  output: 'standalone',
  // Standalone output traces files from the workspace root.
  outputFileTracingRoot: new URL('../../', import.meta.url).pathname,
};

export default withNextIntl(nextConfig);
