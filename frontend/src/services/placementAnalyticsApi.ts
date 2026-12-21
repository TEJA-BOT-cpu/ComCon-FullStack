import { PlacementAnalytics } from "@/types/placementAnalytics";
import { apiRequest, serverFetchPublic } from "./apiClient";

export function placementAnalyticsPath(year: number | null = null) {
  return "/api/companies/placement-analytics" + (year === null ? "" : `?placementYear=${encodeURIComponent(String(year))}`);
}
export const fetchPlacementAnalytics = (year: number | null = null) =>
  apiRequest<PlacementAnalytics>(placementAnalyticsPath(year));
export const fetchPlacementAnalyticsServer = () =>
  serverFetchPublic<PlacementAnalytics>(placementAnalyticsPath());
