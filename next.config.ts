/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // fully static export
  images: {
    unoptimized: true, // disables Next.js image optimization
  },
};

module.exports = nextConfig;
