import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CompanyWizard } from "../CompanyWizard";
import { PlacementDetails } from "../PlacementDetails";
import { companyDraft } from "@/lib/placementDraft";
import { Company } from "@/types/company";
import { PlacementDrive } from "@/types/placement";
import { createCompany, updateCompany } from "@/services/companyApi";
import { createPlacementDrive, deletePlacementDrive, savePlacementProfile, updatePlacementDrive } from "@/services/placementApi";
import { ApiRequestError } from "@/services/apiClient";

vi.mock("@/services/companyApi", () => ({ createCompany: vi.fn(), updateCompany: vi.fn() }));
vi.mock("@/services/placementApi", () => ({
  createPlacementDrive: vi.fn(), updatePlacementDrive: vi.fn(), deletePlacementDrive: vi.fn(), savePlacementProfile: vi.fn(),
}));

const company: Company = {
  ...companyDraft(), id: 1, name: "Example Technology", industry: "Software", headquarters: "Hyderabad",
  description: "Example company", alumniExperienceCount: 0, createdAt: "2026-01-01", updatedAt: "2026-01-01",
  jobRoles: "Legacy developer information",
};
const drive: PlacementDrive = {
  id: 5, companyId: 1, placementYear: 2027, title: "Campus recruitment", driveDate: null, notes: null,
  roles: [{
    id: 6, position: 1, title: "Engineer", employmentType: "FULL_TIME", location: null, description: null,
    annualCtcInr: 1200000, annualBaseSalaryInr: null, joiningBonusInr: null, monthlyStipendInr: null,
    preparationGuidance: null, skills: ["Java"], eligibility: null, rounds: [], placementRecord: null,
  }],
};
const set = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label, { exact: false }), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
function inputCompany() {
  set("Company name", company.name); set("Industry", company.industry); set("Headquarters", company.headquarters); set("Company overview", company.description);
}
function inputDrive() {
  click("Continue"); click("Add placement drive");
  set("Drive title", drive.title); set("Placement year", "2027"); set("Role title", "Engineer");
  set("Annual CTC", "1200000"); set("Required skills", "Java, SQL, Java");
}

describe("Company placement wizard", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(createCompany).mockResolvedValue(company);
    vi.mocked(updateCompany).mockResolvedValue(company);
    vi.mocked(createPlacementDrive).mockResolvedValue(drive);
    vi.mocked(updatePlacementDrive).mockResolvedValue(drive);
    vi.mocked(savePlacementProfile).mockResolvedValue({ companyId: 1, foundedYear: 2000, companySize: null, careersUrl: null });
    vi.mocked(deletePlacementDrive).mockResolvedValue(undefined);
  });
  afterEach(cleanup);

  it("validates required company fields and saves structured drive data with null for undisclosed numbers", async () => {
    const onSaved = vi.fn();
    render(<CompanyWizard onSaved={onSaved}/>);
    click("Continue");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter company name");
    inputCompany(); set("Founded year", "2000"); inputDrive();
    click("Continue"); set("Minimum CGPA", "7.5"); set("Eligible branches", "CSE, IT");
    click("Continue"); click("Add recruitment round"); set("Round name", "Technical interview"); set("Round type", "Interview");
    click("Continue"); set("Applied students", "20"); set("Shortlisted students", "10"); set("Selected students", "11");
    click("Continue"); expect(screen.getByRole("alert")).toHaveTextContent("selected ≤ shortlisted ≤ applied");
    set("Selected students", "5");
    click("Continue"); click("Create company");
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(company.name));
    expect(createCompany).toHaveBeenCalledTimes(1);
    expect(savePlacementProfile).toHaveBeenCalledWith(1, { foundedYear: 2000, careersUrl: null, companySize: null });
    expect(createPlacementDrive).toHaveBeenCalledWith(1, expect.objectContaining({ placementYear: 2027, roles: [expect.objectContaining({
      annualCtcInr: 1200000, monthlyStipendInr: null, skills: ["Java", "SQL"],
      eligibility: expect.objectContaining({ minimumCgpa: 7.5, branches: ["CSE", "IT"] }),
      rounds: [expect.objectContaining({ name: "Technical interview", durationMinutes: null })],
      placementRecord: { appliedCount: 20, shortlistedCount: 10, selectedCount: 5 },
    })] }));
  });

  it("does not rewrite unchanged existing company or drive data", async () => {
    const onSaved = vi.fn();
    render(<CompanyWizard initialCompany={company} initialDrives={[drive]} onSaved={onSaved}/>);
    fireEvent.click(screen.getByRole("button", { name: /Review/ }));
    expect(screen.getByText("Legacy developer information")).toBeInTheDocument();
    click("Save changes");
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(updateCompany).not.toHaveBeenCalled();
    expect(updatePlacementDrive).not.toHaveBeenCalled();
    expect(deletePlacementDrive).not.toHaveBeenCalled();
  });

  it("updates only a changed existing drive and preserves other drives", async () => {
    const onSaved = vi.fn();
    const other = { ...drive, id: 8, title: "Previous drive", placementYear: 2026 };
    render(<CompanyWizard initialCompany={company} initialDrives={[drive, other]} onSaved={onSaved}/>);
    click("Continue");
    fireEvent.change(screen.getAllByLabelText("Role title", { exact: false })[0], { target: { value: "Senior Engineer" } });
    fireEvent.click(screen.getByRole("button", { name: /Review/ }));
    click("Save changes");
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(updatePlacementDrive).toHaveBeenCalledTimes(1);
    expect(updatePlacementDrive).toHaveBeenCalledWith(1, 5, expect.objectContaining({ roles: [expect.objectContaining({ title: "Senior Engineer" })] }));
    expect(createPlacementDrive).not.toHaveBeenCalled();
  });

  it("retains confirmed saves and allows retry after a rejected drive request", async () => {
    vi.mocked(createPlacementDrive).mockRejectedValueOnce(new ApiRequestError(400, "Invalid drive"));
    const onSaved = vi.fn();
    render(<CompanyWizard onSaved={onSaved}/>);
    inputCompany(); inputDrive();
    fireEvent.click(screen.getByRole("button", { name: /Review/ }));
    click("Create company");
    await screen.findByRole("alert");
    expect(createCompany).toHaveBeenCalledTimes(1);
    click("Create company");
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(createCompany).toHaveBeenCalledTimes(1);
    expect(createPlacementDrive).toHaveBeenCalledTimes(2);
  });

  it("requires confirmation before deleting a saved drive", async () => {
    const onSaved = vi.fn();
    render(<CompanyWizard initialCompany={company} initialDrives={[drive]} onSaved={onSaved}/>);
    click("Continue"); click("Remove drive");
    fireEvent.click(screen.getByRole("button", { name: /Review/ }));
    click("Save changes"); expect(screen.getByRole("alert")).toHaveTextContent("Confirm the removal");
    expect(deletePlacementDrive).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText(/I confirm deletion/)); click("Save changes");
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(deletePlacementDrive).toHaveBeenCalledWith(1, 5);
  });

  it("renders the structured drive on the public details view without inventing results", () => {
    render(<PlacementDetails drives={[drive]}/>);
    expect(screen.getByText("Placement year 2027")).toBeInTheDocument();
    expect(screen.getByText("₹12,00,000")).toBeInTheDocument();
    expect(screen.queryByText("Placement results")).not.toBeInTheDocument();
  });
});
