export interface UpcomingDrive {
  id: number;
  companyId: number;
  companyName: string;
  industry: string;
  headquarters: string;
  title: string;
  placementYear: number;
  driveDate: string;
  roleCount: number;
}
export interface UpcomingDrives {
  today: string;
  from: string;
  to: string;
  selectedDate: string | null;
  days: { date: string; count: number }[];
  items: UpcomingDrive[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
export type DriveEventType = "SCHEDULED" | "RESCHEDULED" | "CANCELLED";
export interface DriveNotification {
  id: number;
  companyId: number;
  companyName: string;
  driveId: number | null;
  eventType: DriveEventType;
  driveTitle: string;
  placementYear: number;
  driveDate: string;
  previousDriveDate: string | null;
  createdAt: string;
  read: boolean;
}
export interface DriveNotifications {
  items: DriveNotification[];
  unreadCount: number;
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
