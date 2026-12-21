import type { Metadata } from "next";
import { UpcomingDriveCalendar } from "@/components/UpcomingDriveCalendar";
import { campusToday } from "@/lib/driveDates";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Upcoming placement drives | ComCon", description: "Browse published campus placement-drive dates." };

export default function DrivesPage() {
  return <UpcomingDriveCalendar initialToday={campusToday()}/>;
}
