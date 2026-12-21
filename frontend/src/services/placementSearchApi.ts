import { emptyPlacementFilters, PlacementSearchFilters, PlacementSearchResponse } from "@/types/placementSearch";
import { apiRequest, serverFetchPublic } from "./apiClient";

export function placementSearchPath(filters: PlacementSearchFilters = emptyPlacementFilters, page = 0) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value.trim()) params.set(key, value.trim());
  params.set("page", String(page));
  params.set("size", "20");
  return `/api/companies/placement-search?${params.toString()}`;
}
export const searchPlacements = (filters: PlacementSearchFilters, page = 0) =>
  apiRequest<PlacementSearchResponse>(placementSearchPath(filters, page));
export const searchPlacementsServer = () =>
  serverFetchPublic<PlacementSearchResponse>(placementSearchPath());
