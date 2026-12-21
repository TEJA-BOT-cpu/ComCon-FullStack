import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlacementAnalyticsDashboard } from "../PlacementAnalyticsDashboard";
import { fetchPlacementAnalytics, placementAnalyticsPath } from "@/services/placementAnalyticsApi";
import { PlacementAnalytics, PlacementAnalyticsSummary } from "@/types/placementAnalytics";

vi.mock("@/services/placementAnalyticsApi", async importOriginal => ({
  ...await importOriginal<typeof import("@/services/placementAnalyticsApi")>(),
  fetchPlacementAnalytics: vi.fn(),
}));

const reported: PlacementAnalyticsSummary = {
  companyCount: 1, driveCount: 1, roleCount: 2,
  reportedOutcomeRoles: 1, appliedCount: 200, shortlistedCount: 50, selectedCount: 0,
  selectionRatePercent: 0, reportedCtcRoles: 1, minimumCtcInr: 800000, averageCtcInr: 800000, maximumCtcInr: 800000,
};
const unknown: PlacementAnalyticsSummary = {
  companyCount: 1, driveCount: 1, roleCount: 1,
  reportedOutcomeRoles: 0, appliedCount: null, shortlistedCount: null, selectedCount: null,
  selectionRatePercent: null, reportedCtcRoles: 0, minimumCtcInr: null, averageCtcInr: null, maximumCtcInr: null,
};
const all: PlacementAnalytics = {
  placementYear: null,
  summary: { ...reported, companyCount: 2, driveCount: 2, roleCount: 3 },
  yearlyTrends: [{ placementYear: 2026, summary: unknown }, { placementYear: 2027, summary: reported }],
  companies: [
    { companyId: 2, companyName: "Example Technologies", industry: "IT", summary: reported },
    { companyId: 3, companyName: "Example Systems", industry: "IT", summary: unknown },
  ],
  topSkills: [{ skill: "Java", roleCount: 2 }],
};
const selected: PlacementAnalytics = { ...all, placementYear: 2026, summary: unknown, companies: [all.companies[1]], topSkills: [] };
function section(name: string) {
  return within(screen.getByRole("heading", { name }).closest("section")!);
}

describe("Placement analytics dashboard", () => {
  beforeEach(() => { vi.resetAllMocks(); vi.mocked(fetchPlacementAnalytics).mockResolvedValue(selected); });
  afterEach(cleanup);

  it("serializes optional year filters", () => {
    expect(placementAnalyticsPath()).toBe("/api/companies/placement-analytics");
    expect(placementAnalyticsPath(2027)).toBe("/api/companies/placement-analytics?placementYear=2027");
  });

  it("shows aggregate counts, recorded zero outcomes, CTC coverage and company links", () => {
    render(<PlacementAnalyticsDashboard initialData={all} initialError={null}/>);
    expect(screen.getByRole("heading", { name: "Placement analytics" })).toBeInTheDocument();
    const recruitment = section("Recruitment outcomes");
    expect(recruitment.getByText("200")).toBeInTheDocument();
    expect(recruitment.getByText("50")).toBeInTheDocument();
    expect(recruitment.getByText("0")).toBeInTheDocument();
    expect(recruitment.getByText("0%")).toBeInTheDocument();
    expect(recruitment.getByText("1 of 3 roles")).toBeInTheDocument();
    expect(section("Annual compensation").getAllByText("₹8,00,000")).toHaveLength(3);
    expect(section("Annual compensation").getByText("1 of 3 roles")).toBeInTheDocument();
    expect(section("Most requested skills").getByText("Java")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Example Technologies" })).toHaveAttribute("href", "/companies/2?tab=placements");
    expect(section("Company-wise placement statistics").getByText("Not reported")).toBeInTheDocument();
  });

  it("selecting a trend year uses the backend and retains metric choice", async () => {
    render(<PlacementAnalyticsDashboard initialData={all} initialError={null}/>);
    fireEvent.click(screen.getByRole("button", { name: "Selections" }));
    expect(screen.getByRole("button", { name: "Selections" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Filter to 2026; Selections: Not reported" }));
    await waitFor(() => expect(fetchPlacementAnalytics).toHaveBeenCalledWith(2026));
    await screen.findByText("No recruitment outcomes were reported for this selection.");
    expect(screen.getByLabelText("Placement year")).toHaveValue("2026");
    expect(screen.getByRole("button", { name: "Selections" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Filter to 2027; Selections: 0" })).toBeInTheDocument();
    expect(section("Annual compensation").getAllByText("Not disclosed")).toHaveLength(3);
  });

  it("uses year selector, restores all years, and retries a failed request", async () => {
    render(<PlacementAnalyticsDashboard initialData={all} initialError={null}/>);
    vi.mocked(fetchPlacementAnalytics).mockRejectedValueOnce(new Error("Backend unavailable")).mockResolvedValueOnce(selected).mockResolvedValueOnce(all);
    fireEvent.change(screen.getByLabelText("Placement year"), { target: { value: "2026" } });
    await screen.findByRole("alert");
    expect(screen.queryByText("₹8,00,000")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText("No recruitment outcomes were reported for this selection.");
    expect(fetchPlacementAnalytics).toHaveBeenLastCalledWith(2026);
    fireEvent.change(screen.getByLabelText("Placement year"), { target: { value: "" } });
    await screen.findByText("Example Technologies");
    expect(fetchPlacementAnalytics).toHaveBeenLastCalledWith(null);
  });

  it("shows an empty state when no structured placement drives exist", () => {
    const summary = { ...unknown, companyCount: 0, driveCount: 0, roleCount: 0 };
    render(<PlacementAnalyticsDashboard initialData={{ placementYear: null, summary, yearlyTrends: [], companies: [], topSkills: [] }} initialError={null}/>);
    expect(screen.getByText(/No placement drives are published/)).toBeInTheDocument();
    expect(screen.getByText("No placement years have been published yet.")).toBeInTheDocument();
    expect(screen.getByText("No company placement drives for this selection.")).toBeInTheDocument();
    expect(section("Recruitment outcomes").queryByText("0%")).not.toBeInTheDocument();
  });
});
