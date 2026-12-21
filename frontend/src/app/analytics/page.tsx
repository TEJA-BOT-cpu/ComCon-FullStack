import { PlacementAnalyticsDashboard } from "@/components/PlacementAnalyticsDashboard";
import { fetchPlacementAnalyticsServer } from "@/services/placementAnalyticsApi";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const { data, error } = await fetchPlacementAnalyticsServer();
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <PlacementAnalyticsDashboard initialData={data} initialError={error} />
    </div>
  );
}
