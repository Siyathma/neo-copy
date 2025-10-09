/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true, // disables Next.js image optimization
    loader: 'custom',
    loaderFile: './image-loader.ts',
  },
  eslint: {
    ignoreDuringBuilds: true, // <-- ignore ESLint errors during build
  },
  // Disable sharp completely
  experimental: {
    disableOptimizedLoading: true,
  },
};

module.exports = nextConfig;
