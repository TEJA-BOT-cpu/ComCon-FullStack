import { API_BASE_URL } from "@/lib/env";
import type { Company } from "@/types/company";

export function companyLogoUrl(id: number): string {
  return `${API_BASE_URL}/api/companies/${id}/logo`;
}

export function resolveCompanyLogo(company: Pick<Company, "id" | "logoUrl" | "hasUploadedLogo">): string | null {
  return company.hasUploadedLogo ? companyLogoUrl(company.id) : company.logoUrl || null;
}

export function validateLogoFile(file: File): string | null {
  if (!file.size) return "Choose a non-empty logo image.";
  if (file.size > 2 * 1024 * 1024) return "Logo files must be 2 MB or smaller.";
  if (file.type && !["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    return "Choose a PNG, JPEG or WebP image.";
  }
  return null;
}
