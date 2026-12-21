import {
  AlumniExperience,
  CreateAlumniExperiencePayload,
} from "@/types/alumni";
import { apiRequest, serverFetchPublic } from "./apiClient";

export async function fetchCompanyExperiences(
  companyId: number | string
): Promise<AlumniExperience[]> {
  return apiRequest<AlumniExperience[]>(`/api/companies/${companyId}/experiences`);
}

export async function fetchCompanyExperiencesServer(companyId: number | string) {
  return serverFetchPublic<AlumniExperience[]>(`/api/companies/${companyId}/experiences`);
}

export async function submitAlumniExperience(
  companyId: number | string,
  payload: CreateAlumniExperiencePayload
): Promise<AlumniExperience> {
  return apiRequest<AlumniExperience>(`/api/companies/${companyId}/experiences`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchMyExperiences(): Promise<AlumniExperience[]> {
  return apiRequest<AlumniExperience[]>("/api/experiences/mine");
}
