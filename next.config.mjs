/** @type {import('next').NextConfig} */

// Log a warning about missing env vars during local dev.
// In production, API routes will surface errors when vars are missing.
// We do NOT throw here — Next.js config runs during build when vars may not exist.
if (process.env.NODE_ENV !== 'production') {
    try {
        const { validateEnv } = await import('./lib/validateEnv.js');
        validateEnv({ strict: false });
    } catch {
        // non-fatal
    }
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

