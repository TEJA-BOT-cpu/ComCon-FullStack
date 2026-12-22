import { API_BASE_URL } from "@/lib/env";

export interface ApiErrorBody {
  timestamp?: string;
  status: number;
  error: string;
  message: string;
  path?: string;
  fieldErrors?: Record<string, string> | null;
}

export class ApiRequestError extends Error {
  readonly status: number;
  readonly fieldErrors?: Record<string, string> | null;

  constructor(
    status: number,
    message: string,
    fieldErrors?: Record<string, string> | null
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const MUTATING_METHODS = new Set(["POST", "PUT", "DELETE", "PATCH"]);

function readCookie(name: string): string | null {
  if (typeof document === "undefined") {
    return null;
  }
  const cookies = document.cookie ? document.cookie.split(";") : [];
  for (const raw of cookies) {
    const idx = raw.indexOf("=");
    if (idx === -1) continue;
    const key = raw.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(raw.slice(idx + 1).trim());
    }
  }
  return null;
}

async function resolveCsrfHeader(): Promise<{ headerName: string; token: string } | null> {
  const cookieToken = readCookie("XSRF-TOKEN");
  if (cookieToken) {
    return { headerName: "X-XSRF-TOKEN", token: cookieToken };
  }
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/csrf`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return null;
    // Spring's response token may be XOR-masked for BREACH protection.
    // SPA header requests require the raw token issued in the cookie.
    const freshCookie = readCookie("XSRF-TOKEN");
    if (freshCookie) {
      return { headerName: "X-XSRF-TOKEN", token: freshCookie };
    }
    return null;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (MUTATING_METHODS.has(method)) {
    const csrf = await resolveCsrfHeader();
    if (csrf) {
      headers.set(csrf.headerName, csrf.token);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      method,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new ApiRequestError(
      0,
      "Unable to reach the ComCon backend service. Please verify that the server is running."
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const body = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const apiErr = body as ApiErrorBody | null;
    const fallbackMessage =
      response.status === 401
        ? "Please sign in with Google to continue."
        : response.status === 403
          ? "You do not have permission to perform this action."
          : response.status === 404
            ? "The requested resource was not found."
            : `Request failed with status ${response.status}.`;
    throw new ApiRequestError(
      response.status,
      apiErr?.message || fallbackMessage,
      apiErr?.fieldErrors
    );
  }

  if (!isJson || body === null) {
    throw new ApiRequestError(503, "The backend is starting or returned an unexpected response. Please retry shortly.");
  }
  return body as T;
}

export async function serverFetchPublic<T>(path: string): Promise<{
  data: T | null;
  error: string | null;
  status: number;
}> {
  try {
    // Server Components use the private Docker address. Never expose it
    // as a NEXT_PUBLIC variable or send session cookies from this public fetch.
    const serverBase = (process.env.INTERNAL_API_URL || API_BASE_URL).replace(/\/+$/, "");
    if (!serverBase) throw new Error("Missing server API URL");
    const response = await fetch(`${serverBase}${path}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) {
      const errBody = (await response.json().catch(() => null)) as ApiErrorBody | null;
      return {
        data: null,
        error: errBody?.message || `Backend responded with status ${response.status}.`,
        status: response.status,
      };
    }
    if (!response.headers.get("content-type")?.includes("application/json")) {
      return { data: null, error: "The backend is starting or returned an unexpected response. Please retry shortly.", status: 503 };
    }
    const data = (await response.json()) as T;
    return { data, error: null, status: response.status };
  } catch {
    return {
      data: null,
      error: "Unable to connect to the ComCon backend server.",
      status: 0,
    };
  }
}
