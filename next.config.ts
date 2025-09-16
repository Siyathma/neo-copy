/** @type {import('next').NextConfig} */
const nextConfig = {

  images: {
    unoptimized: true, // disables Next.js image optimization
  },
  eslint: {
    ignoreDuringBuilds: true, // <-- ignore ESLint errors during build
  },
};

module.exports = nextConfig;
