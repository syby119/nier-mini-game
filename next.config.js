/** @type {import('next').NextConfig} */
const { PHASE_DEVELOPMENT_SERVER } = require('next/constants')
const createNextIntlPlugin = require('next-intl/plugin')
const withNextIntl = createNextIntlPlugin()
const nextConfig = {
  reactStrictMode: false,
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [{ source: '/zh-hk/ranking', destination: '/ranking', permanent: false }]
  },
  async headers() {
    return [{
      source: '/api/:path*',
      headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
    }]
  },
  env: {
    SKIP_LOADING_ANIMATION: process.env.SKIP_LOADING_ANIMATION,
    SKIP_TITLE_ANIMATION: process.env.SKIP_TITLE_ANIMATION,
  },
}

module.exports = async phase => {
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    const { initOpenNextCloudflareForDev } = await import('@opennextjs/cloudflare')
    await initOpenNextCloudflareForDev()
  }
  return withNextIntl(nextConfig)
}
