import { Company, CompanyFormPayload } from "@/types/company";
import { apiRequest, serverFetchPublic } from "./apiClient";

export interface CompanyQueryParams {
  q?: string;
  industry?: string;
  featured?: boolean;
}

function buildQueryString(params: CompanyQueryParams = {}): string {
  const sp = new URLSearchParams();
  if (params.q && params.q.trim()) sp.set("q", params.q.trim());
  if (params.industry && params.industry.trim()) sp.set("industry", params.industry.trim());
  if (params.featured !== undefined) sp.set("featured", String(params.featured));
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export async function fetchCompanies(params: CompanyQueryParams = {}): Promise<Company[]> {
  return apiRequest<Company[]>(`/api/companies${buildQueryString(params)}`);
}

export async function fetchCompaniesServer(params: CompanyQueryParams = {}) {
  return serverFetchPublic<Company[]>(`/api/companies${buildQueryString(params)}`);
}

export async function fetchIndustries(): Promise<string[]> {
  return apiRequest<string[]>("/api/industries");
}

export async function fetchIndustriesServer() {
  return serverFetchPublic<string[]>("/api/industries");
}

export async function fetchCompanyById(id: number | string): Promise<Company> {
  return apiRequest<Company>(`/api/companies/${id}`);
}

export async function fetchCompanyByIdServer(id: number | string) {
  return serverFetchPublic<Company>(`/api/companies/${id}`);
}

export async function createCompany(payload: CompanyFormPayload): Promise<Company> {
  return apiRequest<Company>("/api/companies", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateCompany(
  id: number | string,
  payload: CompanyFormPayload
): Promise<Company> {
  return apiRequest<Company>(`/api/companies/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deleteCompany(id: number | string): Promise<void> {
  await apiRequest<void>(`/api/companies/${id}`, {
    method: "DELETE",
  });
}
