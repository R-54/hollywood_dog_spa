import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Memoizes components and hooks automatically: don't add useMemo, useCallback or React.memo by hand.
  reactCompiler: true,
};

export default nextConfig;
