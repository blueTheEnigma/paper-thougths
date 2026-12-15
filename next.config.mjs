/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  async redirects() {
    return [
      {
        source: '/salon',
        destination: '/village',
        permanent: true,
      },
      {
        source: '/salon/:path*',
        destination: '/village/:path*',
        permanent: true,
      },
      {
        source: '/join',
        destination: '/sign-up',
        permanent: true,
      },
      {
        source: '/clubs',
        destination: '/events',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
