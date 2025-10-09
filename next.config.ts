/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true, // Disable Next.js image optimization completely
    disableStaticImages: true, // Disable static image imports to prevent blur placeholder generation
  },
  eslint: {
    ignoreDuringBuilds: true, // Ignore ESLint errors during build
  },
  typescript: {
    ignoreBuildErrors: true, // Ignore TypeScript errors during build
  },
  // Webpack configuration for deployment
  webpack: (config: any, { isServer, webpack }: { isServer: boolean; webpack: any }) => {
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
    
    // Handle PNG/JPG/JPEG/GIF/WEBP as static assets (URLs) 
    config.module.rules.push({
      test: /\.(png|jpe?g|gif|webp)$/i,
      type: 'asset/resource',
      generator: {
        filename: 'static/media/[name].[hash][ext]'
      }
    });
    
    // Handle SVG imports as inline data URLs
    config.module.rules.push({
      test: /\.svg$/,
      type: 'asset/inline',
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
