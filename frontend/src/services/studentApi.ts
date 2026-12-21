import { apiRequest } from "./apiClient";
import { signalNotificationsChanged } from "./driveScheduleApi";
import type { SavedCompany, StudentProfile, StudentRecommendations } from "@/types/student";

const base = "/api/student";
export const fetchStudentProfile = () => apiRequest<StudentProfile>(base + "/profile");
export const saveStudentProfile = (profile: StudentProfile) => apiRequest<StudentProfile>(base + "/profile", { method: "PUT", body: JSON.stringify(profile) });
export const clearStudentProfile = () => apiRequest<void>(base + "/profile", { method: "DELETE" });
export const fetchSavedCompanies = () => apiRequest<SavedCompany[]>(base + "/saved-companies");
export const fetchSavedStatus = (id: number) => apiRequest<{ saved: boolean }>(base + "/saved-companies/" + id);
export async function saveCompanyBookmark(id: number) { await apiRequest<void>(base + "/saved-companies/" + id, { method: "PUT" }); signalNotificationsChanged(); }
export async function removeCompanyBookmark(id: number) { await apiRequest<void>(base + "/saved-companies/" + id, { method: "DELETE" }); signalNotificationsChanged(); }
export function fetchStudentRecommendations(year: string, page: number) {
  const params = new URLSearchParams({ page: String(page), size: "12" });
  if (year) params.set("placementYear", year);
  return apiRequest<StudentRecommendations>(base + "/recommendations?" + params.toString());
}
