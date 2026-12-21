export interface PlacementAnalyticsSummary {
  companyCount: number;
  driveCount: number;
  roleCount: number;
  reportedOutcomeRoles: number;
  appliedCount: number | null;
  shortlistedCount: number | null;
  selectedCount: number | null;
  selectionRatePercent: number | null;
  reportedCtcRoles: number;
  minimumCtcInr: number | null;
  averageCtcInr: number | null;
  maximumCtcInr: number | null;
}

export interface PlacementAnalytics {
  placementYear: number | null;
  summary: PlacementAnalyticsSummary;
  yearlyTrends: { placementYear: number; summary: PlacementAnalyticsSummary }[];
  companies: { companyId: number; companyName: string; industry: string; summary: PlacementAnalyticsSummary }[];
  topSkills: { skill: string; roleCount: number }[];
}
