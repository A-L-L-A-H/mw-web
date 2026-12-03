import type { NextConfig } from 'next';

const apiUrl = process.env.API_URL_INTERNAL ?? 'http://127.0.0.1:8787';

export const webProxyRewrites: NextConfig['rewrites'] = async () => ({
  beforeFiles: [
    { source: '/api/:path*', destination: apiUrl + '/api/:path*' },
    { source: '/v1/:path*', destination: apiUrl + '/v1/:path*' },
    { source: '/health', destination: apiUrl + '/health' },
  ],
});

const nextConfig: NextConfig = {
  async rewrites() {
    return webProxyRewrites();
  },
};

export default nextConfig;
