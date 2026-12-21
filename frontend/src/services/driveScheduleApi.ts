import { apiRequest } from "./apiClient";
import type { DriveNotifications, UpcomingDrives } from "@/types/driveSchedule";

export const NOTIFICATION_CHANGE_EVENT = "comcon:notifications-changed";
export function signalNotificationsChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(NOTIFICATION_CHANGE_EVENT));
}
export function fetchUpcomingDrives(from: string, to: string, day: string, page: number) {
  const params = new URLSearchParams({ from, to, page: String(page), size: "12" });
  if (day) params.set("day", day);
  return apiRequest<UpcomingDrives>("/api/companies/upcoming-drives?" + params);
}
const inbox = "/api/student/notifications";
export function fetchNotifications(unreadOnly: boolean, page: number) {
  const params = new URLSearchParams({ unreadOnly: String(unreadOnly), page: String(page), size: "12" });
  return apiRequest<DriveNotifications>(inbox + "?" + params);
}
export const fetchUnreadCount = () => apiRequest<{ unreadCount: number }>(inbox + "/unread-count");
export async function markNotificationRead(id: number) {
  await apiRequest<void>(inbox + "/" + id + "/read", { method: "PUT" });
  signalNotificationsChanged();
}
export async function markAllNotificationsRead() {
  await apiRequest<void>(inbox + "/read-all", { method: "PUT" });
  signalNotificationsChanged();
}
