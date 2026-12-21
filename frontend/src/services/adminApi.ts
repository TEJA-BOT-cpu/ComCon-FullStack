import { AdminDashboardStats } from "@/types/admin";
import { AlumniExperience } from "@/types/alumni";
import { AdminUser, UserRole } from "@/types/user";
import { apiRequest } from "./apiClient";

export async function fetchAdminStats(): Promise<AdminDashboardStats> {
  return apiRequest<AdminDashboardStats>("/api/admin/stats");
}

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  return apiRequest<AdminUser[]>("/api/admin/users");
}

export async function updateAdminUserRole(
  userId: number,
  role: UserRole
): Promise<AdminUser> {
  return apiRequest<AdminUser>(`/api/admin/users/${userId}/role`, {
    method: "PUT",
    body: JSON.stringify({ role }),
  });
}

export async function fetchAdminExperiences(): Promise<AlumniExperience[]> {
  return apiRequest<AlumniExperience[]>("/api/admin/experiences");
}

export async function deleteAdminExperience(experienceId: number): Promise<void> {
  await apiRequest<void>(`/api/admin/experiences/${experienceId}`, {
    method: "DELETE",
  });
}
