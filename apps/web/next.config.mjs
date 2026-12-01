const PRIMUS_FILES = ['./node_modules/@primuslabs/network-core-sdk/dist/**'];

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // The Primus server tool loads its own files at run time, so it must not be bundled.
    serverComponentsExternalPackages: ['@primuslabs/network-core-sdk', 'ethers'],
    outputFileTracingIncludes: { '/api/prove': PRIMUS_FILES, '/api/health': PRIMUS_FILES },
  },
  webpack: (config) => {
    // Node-only and optional modules that wallet libraries reference.
    config.resolve.fallback = { ...config.resolve.fallback, fs: false, net: false, tls: false };
    config.externals.push('pino-pretty', 'lokijs', 'encoding');
    return config;
  },
};
export default nextConfig;
