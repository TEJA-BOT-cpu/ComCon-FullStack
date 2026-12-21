import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlacementSearchExplorer } from "../PlacementSearchExplorer";
import { placementSearchPath, searchPlacements } from "@/services/placementSearchApi";
import { emptyPlacementFilters, PlacementSearchResponse } from "@/types/placementSearch";

vi.mock("@/services/placementSearchApi", async importOriginal => ({
  ...await importOriginal<typeof import("@/services/placementSearchApi")>(),
  searchPlacements: vi.fn(),
}));
const data: PlacementSearchResponse = {
  page: 0, size: 20, totalElements: 21, totalPages: 2,
  items: [{
    companyId: 2, companyName: "Example Technologies", industry: "IT", headquarters: "Hyderabad",
    driveId: 5, driveTitle: "Campus Recruitment", placementYear: 2027, driveDate: null,
    roleId: 1, roleTitle: "Software Engineer", employmentType: "FULL_TIME", location: "Hyderabad",
    annualCtcInr: 800000, monthlyStipendInr: null, minimumCgpa: 7.5, maxActiveBacklogs: 0,
    graduationYear: 2027, minimumPercentage: null, additionalRequirements: null,
    skills: ["Java", "SQL"], eligibleBranches: ["CSE"],
  }],
};
const change = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name, { exact: true }), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("Advanced placement search", () => {
  beforeEach(() => { vi.resetAllMocks(); vi.mocked(searchPlacements).mockResolvedValue(data); });
  afterEach(cleanup);

  it("serializes all nonempty filters, including zero backlogs and literal special characters", () => {
    const url = new URL(placementSearchPath({ ...emptyPlacementFilters, q: "C++ & Java", backlogs: "0", skills: "Java, SQL", cgpa: "8.0" }, 1), "http://localhost");
    expect(url.pathname).toBe("/api/companies/placement-search");
    expect(url.searchParams.get("q")).toBe("C++ & Java");
    expect(url.searchParams.get("backlogs")).toBe("0");
    expect(url.searchParams.get("skills")).toBe("Java, SQL");
    expect(url.searchParams.get("cgpa")).toBe("8.0");
    expect(url.searchParams.get("page")).toBe("1");
    expect(url.searchParams.has("minCtc")).toBe(false);
  });

  it("renders matched role data, preserves missing salary, and links to the exact placement drive", () => {
    render(<PlacementSearchExplorer initialResult={data} initialError={null} industries={["IT"]}/>);
    expect(screen.getByText("Software Engineer")).toBeInTheDocument();
    expect(screen.getByText("₹8,00,000")).toBeInTheDocument();
    expect(screen.getByText("Not disclosed")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View placement details" })).toHaveAttribute("href", "/companies/2?tab=placements#drive-5");
    expect(screen.getByText(/Up to 0 active backlogs/)).toBeInTheDocument();
  });

  it("sends combined filters to the backend and uses applied filters when paginating", async () => {
    render(<PlacementSearchExplorer initialResult={data} initialError={null} industries={["IT"]}/>);
    change("Keyword", "Example"); change("Placement year", "2027"); change("Your branch", "CSE");
    change("Your CGPA", "8"); change("Active backlogs", "0"); change("Required skills", "Java, SQL");
    click("Search placement roles");
    await waitFor(() => expect(searchPlacements).toHaveBeenCalledWith(expect.objectContaining({ q: "Example", placementYear: "2027", branch: "CSE", cgpa: "8", backlogs: "0", skills: "Java, SQL" }), 0));
    await waitFor(() => expect(screen.getByRole("button", { name: "Next" })).toBeEnabled());
    change("Keyword", "Not applied");
    vi.mocked(searchPlacements).mockResolvedValue({ ...data, page: 1 });
    click("Next");
    await waitFor(() => expect(searchPlacements).toHaveBeenLastCalledWith(expect.objectContaining({ q: "Example", backlogs: "0" }), 1));
    await screen.findByText("Page 2 of 2");
  });

  it("rejects invalid CTC bounds and handles no results after resetting", async () => {
    render(<PlacementSearchExplorer initialResult={data} initialError={null} industries={["IT"]}/>);
    change("Min CTC (₹)", "800000"); change("Max CTC (₹)", "600000"); click("Search placement roles");
    expect(screen.getByRole("alert")).toHaveTextContent("Minimum CTC cannot exceed maximum CTC");
    expect(searchPlacements).not.toHaveBeenCalled();
    vi.mocked(searchPlacements).mockResolvedValue({ items: [], page: 0, size: 20, totalElements: 0, totalPages: 0 });
    click("Clear all");
    await screen.findByText("No matching placement roles");
    expect(searchPlacements).toHaveBeenCalledWith(emptyPlacementFilters, 0);
  });
});
