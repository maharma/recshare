import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Images up to 5 MB are uploaded through server actions (default limit is 1 MB).
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
