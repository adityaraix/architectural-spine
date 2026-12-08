/** @type {import('next').NextConfig} */
const nextConfig = {
  // Builds to plain static files in ./out, so the page can be hosted anywhere (GitHub Pages, any web server).
  output: 'export',
  // Set BASE_PATH when the export is served from a sub-path (the portfolio serves it at /projects/claude-control-center/landing-react).
  basePath: process.env.BASE_PATH || '',
  reactStrictMode: true,
  images: { unoptimized: true },
};

export default nextConfig;
