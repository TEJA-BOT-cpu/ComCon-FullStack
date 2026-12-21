import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  ...(process.env.COMCON_STANDALONE === "true" ? { output: "standalone" as const } : {}),
};

export default nextConfig;
