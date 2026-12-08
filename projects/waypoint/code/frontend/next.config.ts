import type { NextConfig } from 'next';

// The backend is a separate service (see ../backend). Routing browser calls
// through this rewrite keeps the API same-origin from the browser's point of
// view, so the session cookie works with plain SameSite=Lax and no CORS
// preflight dance is needed for authenticated requests.
const backendUrl = process.env.BACKEND_URL ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  // Produces a minimal .next/standalone build (its own tiny node_modules)
  // for the Docker image -- see ./Dockerfile. Has no effect on `next dev`.
  output: 'standalone',
  // Rewrites buffer request bodies and cut them off at 10 MB by default, which
  // breaks file uploads. Keep this above the backend's MAX_UPLOAD_MB (the
  // backend enforces the real limit and answers 413).
  experimental: {
    middlewareClientMaxBodySize: '100mb',
    // The proxy gives up on a request after 30 seconds by default. A lesson written by a free AI model can take longer,
    // and a streamed one stays open while it is written, so allow three minutes.
    proxyTimeout: 180_000,
  },
  async rewrites() {
    return [
      {
        source: '/api/backend/:path*',
        destination: `${backendUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
