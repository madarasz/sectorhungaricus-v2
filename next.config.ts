import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  output: 'export',
  // Directory of the exported files (default: out). The build itself always uses .next, also when this is set
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  // Note: redirects() doesn't work with output: 'export'
  // Production redirects are handled by public/_redirects (Netlify)
  // Development fallback is handled by not-found.tsx
};

// `next dev` has its own directory. A build (npm run build, npm run test) overwrites .next,
// so it would break a running dev server that uses the same directory.
const devConfig: NextConfig = {
  ...nextConfig,
  distDir: '.next-dev',
  // Next.js adds the types of distDir to this file. The build must not check the types of an old dev run
  typescript: { tsconfigPath: 'tsconfig.dev.json' },
};

const config = (phase: string) => (phase === PHASE_DEVELOPMENT_SERVER ? devConfig : nextConfig);

export default config;
