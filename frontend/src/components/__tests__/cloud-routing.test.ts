import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("Vercel cloud deployment routing", () => {
  it("does not change Caddy or local development", async () => {
    vi.stubEnv("COMCON_CLOUD_PROXY", "");
    const { default: config } = await import("../../../next.config");
    expect(await config.rewrites?.()).toEqual([]);
  });

  it("proxies only API and OAuth routes to the configured HTTPS backend", async () => {
    vi.stubEnv("COMCON_CLOUD_PROXY", "true");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "/");
    vi.stubEnv("INTERNAL_API_URL", "https://comcon-example.onrender.com/");
    const { default: config } = await import("../../../next.config");
    expect(await config.rewrites?.()).toEqual([
      { source: "/api/:path*", destination: "https://comcon-example.onrender.com/api/:path*" },
      { source: "/oauth2/:path*", destination: "https://comcon-example.onrender.com/oauth2/:path*" },
      { source: "/login/oauth2/:path*", destination: "https://comcon-example.onrender.com/login/oauth2/:path*" },
    ]);
  });

  it("rejects an insecure cloud origin", async () => {
    vi.stubEnv("COMCON_CLOUD_PROXY", "true");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "/");
    vi.stubEnv("INTERNAL_API_URL", "http://comcon-example.onrender.com");
    const { default: config } = await import("../../../next.config");
    await expect(config.rewrites?.()).rejects.toThrow("HTTPS origin");
  });

  it("rejects a cloud build that would bypass the same-origin proxy", async () => {
    vi.stubEnv("COMCON_CLOUD_PROXY", "true");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://comcon-example.onrender.com");
    vi.stubEnv("INTERNAL_API_URL", "https://comcon-example.onrender.com");
    const { default: config } = await import("../../../next.config");
    await expect(config.rewrites?.()).rejects.toThrow("NEXT_PUBLIC_API_URL=/");
  });

  it("does not treat Render's HTML wake-up page as a successful API response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => new Response("<html>Starting</html>", {
      headers: { "Content-Type": "text/html" },
      status: 200,
    })));
    vi.stubEnv("NEXT_PUBLIC_API_URL", "/");
    vi.stubEnv("INTERNAL_API_URL", "https://comcon-example.onrender.com");
    const { apiRequest, serverFetchPublic } = await import("@/services/apiClient");
    await expect(apiRequest("/api/auth/me")).rejects.toMatchObject({ status: 503 });
    expect(await serverFetchPublic("/api/companies")).toMatchObject({ status: 503, data: null });
  });
});
