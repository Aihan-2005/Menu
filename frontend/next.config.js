/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const configured = process.env.BACKEND_URL ?? 'http://127.0.0.1:5000';
    const backend = new URL(configured);
    if (!['http:', 'https:'].includes(backend.protocol) ||
        backend.pathname !== '/' || backend.search || backend.hash ||
        backend.username || backend.password) {
      throw new Error('BACKEND_URL must be an HTTP(S) origin, without a path or credentials.');
    }
    return [{ source: '/api/:path*', destination: `${backend.origin}/api/:path*` }];
  },
  images: {
    domains: ['localhost'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
}

module.exports = nextConfig

