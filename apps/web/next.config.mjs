/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@signalx-pro/shared"],
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;

