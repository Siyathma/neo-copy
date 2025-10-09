/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true, // Disable Next.js image optimization completely
  },
  eslint: {
    ignoreDuringBuilds: true, // Ignore ESLint errors during build
  },
  typescript: {
    ignoreBuildErrors: true, // Ignore TypeScript errors during build
  },
  // Webpack configuration for deployment
  webpack: (config, { isServer }) => {
    // Handle sharp and lightningcss native modules
    if (isServer) {
      config.externals.push('sharp');
    }
    
    // Ignore optional native dependencies that may cause issues in deployment
    config.resolve.alias = {
      ...config.resolve.alias,
      'lightningcss-linux-x64-gnu': false,
      'lightningcss-linux-arm64-gnu': false,
      'lightningcss-darwin-x64': false,
      'lightningcss-darwin-arm64': false,
      'lightningcss-win32-x64-msvc': false,
    };
    
    return config;
  },
};

module.exports = nextConfig;
