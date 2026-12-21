// NEXT_PUBLIC_API_URL=/ is the same-origin deployment mode.
export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8082"
).replace(/\/+$/, "");

export function getGoogleSignInUrl(): string {
  return `${API_BASE_URL}/oauth2/authorization/google`;
}
