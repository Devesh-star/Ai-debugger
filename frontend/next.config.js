/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ["avatars.githubusercontent.com", "github.com"],
  },
  // Disable strict mode to avoid double-render issues in dev
  reactStrictMode: false,
};

module.exports = nextConfig;
