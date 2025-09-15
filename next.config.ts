/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // fully static export
  images: {
    unoptimized: true, // disables Next.js image optimization
  },
  eslint: {
    ignoreDuringBuilds: true, // <-- ignore ESLint errors during build
  },
};

module.exports = nextConfig;
