import { PlacementDrive, PlacementDriveRequest, PlacementProfile, PlacementProfileRequest } from "@/types/placement";
import { apiRequest, serverFetchPublic } from "./apiClient";

const profilePath = (id: number | string) => `/api/companies/${id}/placement-profile`;
const drivesPath = (id: number | string) => `/api/companies/${id}/placement-drives`;
const drivePath = (id: number | string, driveId: number) => `${drivesPath(id)}/${driveId}`;

export const fetchPlacementProfile = (id: number | string) => apiRequest<PlacementProfile>(profilePath(id));
export const fetchPlacementDrives = (id: number | string) => apiRequest<PlacementDrive[]>(drivesPath(id));
export const fetchPlacementProfileServer = (id: number | string) => serverFetchPublic<PlacementProfile>(profilePath(id));
export const fetchPlacementDrivesServer = (id: number | string) => serverFetchPublic<PlacementDrive[]>(drivesPath(id));
export const savePlacementProfile = (id: number, payload: PlacementProfileRequest) =>
  apiRequest<PlacementProfile>(profilePath(id), { method: "PUT", body: JSON.stringify(payload) });
export const createPlacementDrive = (id: number, payload: PlacementDriveRequest) =>
  apiRequest<PlacementDrive>(drivesPath(id), { method: "POST", body: JSON.stringify(payload) });
export const updatePlacementDrive = (id: number, driveId: number, payload: PlacementDriveRequest) =>
  apiRequest<PlacementDrive>(drivePath(id, driveId), { method: "PUT", body: JSON.stringify(payload) });
export const deletePlacementDrive = (id: number, driveId: number) =>
  apiRequest<void>(drivePath(id, driveId), { method: "DELETE" });
