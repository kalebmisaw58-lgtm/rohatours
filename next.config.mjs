/** @type {import('next').NextConfig} */

// Validate environment variables at build/server start time
// Skip during 'next dev' initial compile when .env may not be fully loaded yet
if (process.env.NODE_ENV === 'production') {
    const { validateEnv } = await import('./lib/validateEnv.js');
    validateEnv({ strict: true });
} else {
    const { validateEnv } = await import('./lib/validateEnv.js');
    validateEnv({ strict: false });
}

const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: '/Public/:path*',
        destination: '/:path*',
      },
      {
        source: '/staff.html',
        destination: '/staff',
      },
    ];
  },
};

export default nextConfig;

