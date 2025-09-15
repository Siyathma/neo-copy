/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'undefined', 
  images: {
    unoptimized: true, // disables Next.js image optimization
  },
  eslint: {
    ignoreDuringBuilds: true, // <-- ignore ESLint errors during build
  },
};

module.exports = nextConfig;
