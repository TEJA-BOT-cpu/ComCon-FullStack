import type { NextConfig } from "next";

// The single-host Docker deployment uses Caddy for routing. Vercel needs
// its own same-origin reverse proxy, enabled only in the cloud environment.
const cloudProxy = process.env.COMCON_CLOUD_PROXY === "true";
const proxyPaths = ["/api/:path*", "/oauth2/:path*", "/login/oauth2/:path*"];

function cloudOrigin(): string {
  const configured = process.env.INTERNAL_API_URL;
  if (process.env.NEXT_PUBLIC_API_URL !== "/" || !configured) {
    throw new Error("Cloud proxy requires NEXT_PUBLIC_API_URL=/ and INTERNAL_API_URL");
  }
  const url = new URL(configured);
  if (url.protocol !== "https:" || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
    throw new Error("INTERNAL_API_URL must be an HTTPS origin without a path or credentials");
  }
  return url.origin;
}

const nextConfig: NextConfig = {
  async rewrites() {
    if (!cloudProxy) return [];
    const origin = cloudOrigin();
    return proxyPaths.map((source) => ({ source, destination: origin + source }));
  },
  reactStrictMode: true,
  poweredByHeader: false,
  ...(process.env.COMCON_STANDALONE === "true" ? { output: "standalone" as const } : {}),
};

export default nextConfig;
