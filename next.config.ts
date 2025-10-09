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
  typescript: {
    ignoreBuildErrors: true, // Ignore TypeScript errors during build
  },
  // Disable sharp completely - images are served as-is
  experimental: {
    disableOptimizedLoading: true,
  },
  // Skip sharp installation warnings
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals.push('sharp');
    }
    return config;
  },
};

module.exports = nextConfig;
