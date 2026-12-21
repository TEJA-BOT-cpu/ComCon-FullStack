import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  document.cookie = "XSRF-TOKEN=; Max-Age=0; path=/";
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("deployment API configuration", () => {
  it("keeps browser URLs same-origin and forwards only public server requests to the private API", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "/");
    vi.stubEnv("INTERNAL_API_URL", "http://backend:8082/");
    const fetch = vi.fn().mockResolvedValue(new Response("[]", {
      headers: { "Content-Type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetch);
    const { API_BASE_URL, getGoogleSignInUrl } = await import("@/lib/env");
    const { resolveCompanyLogo } = await import("@/lib/companyLogo");
    const { apiRequest, serverFetchPublic } = await import("@/services/apiClient");
    expect(API_BASE_URL).toBe("");
    expect(getGoogleSignInUrl()).toBe("/oauth2/authorization/google");
    expect(resolveCompanyLogo({ id: 5, hasUploadedLogo: true, logoUrl: null })).toBe("/api/companies/5/logo");
    await apiRequest("/api/student/bookmarks");
    expect(fetch).toHaveBeenCalledWith("/api/student/bookmarks", expect.objectContaining({ credentials: "include" }));
    fetch.mockResolvedValueOnce(new Response("[]", { headers: { "Content-Type": "application/json" } }));
    const result = await serverFetchPublic("/api/companies");
    expect(result.data).toEqual([]);
    expect(fetch).toHaveBeenLastCalledWith("http://backend:8082/api/companies", {
      method: "GET", headers: { Accept: "application/json" }, cache: "no-store",
    });
  });

  it("uses the raw CSRF cookie after bootstrapping, not the masked JSON response", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "/");
    const fetch = vi.fn()
      .mockImplementationOnce(async () => {
        document.cookie = "XSRF-TOKEN=raw-cookie; path=/";
        return new Response(JSON.stringify({ token: "masked-token", headerName: "X-XSRF-TOKEN" }));
      })
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetch);
    const { apiRequest } = await import("@/services/apiClient");
    await apiRequest("/api/student/notifications/read-all", { method: "PUT" });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[0][0]).toBe("/api/auth/csrf");
    const options = fetch.mock.calls[1][1] as RequestInit;
    expect(new Headers(options.headers).get("X-XSRF-TOKEN")).toBe("raw-cookie");
  });
});
