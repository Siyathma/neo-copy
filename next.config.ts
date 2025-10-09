/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true, // Disable Next.js image optimization completely
    disableStaticImages: false, // Enable static image imports
  },
  eslint: {
    ignoreDuringBuilds: true, // Ignore ESLint errors during build
  },
  typescript: {
    ignoreBuildErrors: true, // Ignore TypeScript errors during build
  },
  // Webpack configuration for deployment
<<<<<<< HEAD
  webpack: (config, { isServer, webpack }) => {
    // SVG handling - import as React components
    config.module.rules.push({
      test: /\.svg$/,
      use: ['@svgr/webpack'],
    });
    
=======
  webpack: (config: any, { isServer, webpack }: { isServer: boolean; webpack: any }) => {
>>>>>>> 383ba5c2c5e7532279600b8801426ec9d4962073
    // Externalize sharp completely to prevent it from being bundled
    config.externals.push('sharp');
    
    // Add fallbacks for sharp
    config.resolve.fallback = {
      ...config.resolve.fallback,
      sharp: false,
    };
    
    // Replace sharp module with a mock
    config.plugins.push(
      new webpack.NormalModuleReplacementPlugin(
        /^sharp$/,
        require.resolve('./sharp-mock.js')
      )
    );
    
    // Handle SVG imports as static assets (URLs) for use with Image component
    config.module.rules.push({
      test: /\.svg$/,
      type: 'asset',
      generator: {
        filename: 'static/media/[name].[hash][ext]'
      }
    });
    
    // Ignore optional native dependencies that may cause issues in deployment
    config.resolve.alias = {
      ...config.resolve.alias,
      'lightningcss-linux-x64-gnu': false,
      'lightningcss-linux-arm64-gnu': false,
      'lightningcss-darwin-x64': false,
      'lightningcss-darwin-arm64': false,
      'lightningcss-win32-x64-msvc': false,
      sharp: false,
    };
    
    return config;
  },
};

module.exports = nextConfig;
