import { apiRequest } from "./apiClient";

export function uploadCompanyLogo(id: number, file: File): Promise<void> {
  const form = new FormData();
  form.append("file", file);
  return apiRequest<void>(`/api/companies/${id}/logo`, { method: "PUT", body: form });
}

export function removeCompanyLogo(id: number): Promise<void> {
  return apiRequest<void>(`/api/companies/${id}/logo`, { method: "DELETE" });
}
