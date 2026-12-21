import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import StudentPage from "@/app/student/page";
import { StudentDashboard } from "../StudentDashboard";
import { CompanyBookmarkButton } from "../CompanyBookmarkButton";
import { useAuth } from "@/hooks/useAuth";
import * as api from "@/services/studentApi";
import type { StudentProfile, StudentRecommendations } from "@/types/student";
import type { AuthUser } from "@/types/user";

vi.mock("@/hooks/useAuth", () => ({ useAuth: vi.fn() }));
vi.mock("@/services/studentApi", () => ({
  fetchStudentProfile: vi.fn(), saveStudentProfile: vi.fn(), clearStudentProfile: vi.fn(),
  fetchSavedCompanies: vi.fn(), fetchSavedStatus: vi.fn(), saveCompanyBookmark: vi.fn(),
  removeCompanyBookmark: vi.fn(), fetchStudentRecommendations: vi.fn(),
}));

const empty: StudentProfile = { branch: null, graduationYear: null, cgpa: null, percentage: null, activeBacklogs: null, skills: [] };
const company = { id: 7, name: "Acme Engineering", industry: "Software", headquarters: "Hyderabad", logoUrl: null };
const recommendations: StudentRecommendations = {
  availableYears: [2027, 2026], placementYear: 2027, page: 0, size: 12,
  totalElements: 2, totalPages: 1, meetsCriteriaCount: 1, reviewRequiredCount: 1, notEligibleCount: 0,
  items: [{
    role: { companyId: 7, companyName: "Acme Engineering", industry: "Software", headquarters: "Hyderabad", driveId: 5, driveTitle: "Campus drive", placementYear: 2027, driveDate: null, roleId: 11, roleTitle: "Engineer", employmentType: "FULL_TIME", location: "Hyderabad", annualCtcInr: 800000, monthlyStipendInr: null, minimumCgpa: 7.5, maxActiveBacklogs: 0, graduationYear: 2027, minimumPercentage: null, additionalRequirements: null, skills: ["Java","SQL"], eligibleBranches: ["CSE"] },
    eligibilityStatus: "MEETS_LISTED_CRITERIA", reasons: ["Your profile meets all published structured academic criteria."], skillMatchPercent: 50, matchedSkills: ["Java"], skillsToReview: ["SQL"],
  }, {
    role: { companyId: 7, companyName: "Acme Engineering", industry: "Software", headquarters: "Hyderabad", driveId: 5, driveTitle: "Campus drive", placementYear: 2027, driveDate: null, roleId: 12, roleTitle: "Intern", employmentType: "INTERNSHIP", location: null, annualCtcInr: null, monthlyStipendInr: null, minimumCgpa: null, maxActiveBacklogs: null, graduationYear: null, minimumPercentage: null, additionalRequirements: null, skills: [], eligibleBranches: [] },
    eligibilityStatus: "REVIEW_REQUIRED", reasons: ["No structured academic eligibility criteria have been disclosed."], skillMatchPercent: null, matchedSkills: [], skillsToReview: [],
  }],
};
const user: AuthUser = { id: 1, name: "Student A", email: "a@example.edu", role: "USER", profileImage: null };
function auth(u: AuthUser | null, loading = false) {
  vi.mocked(useAuth).mockReturnValue({ user: u, loading, error: null, refreshUser: vi.fn(), logout: vi.fn() });
}

describe("Private student placement workspace", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    auth(user);
    vi.mocked(api.fetchStudentProfile).mockResolvedValue(empty);
    vi.mocked(api.fetchSavedCompanies).mockResolvedValue([company]);
    vi.mocked(api.fetchStudentRecommendations).mockResolvedValue(recommendations);
    vi.mocked(api.saveStudentProfile).mockImplementation(async p => p);
    vi.mocked(api.clearStudentProfile).mockResolvedValue(undefined);
    vi.mocked(api.fetchSavedStatus).mockResolvedValue({ saved: false });
    vi.mocked(api.saveCompanyBookmark).mockResolvedValue(undefined);
    vi.mocked(api.removeCompanyBookmark).mockResolvedValue(undefined);
  });
  afterEach(cleanup);

  it("never requests private data before authentication is established", () => {
    auth(null, true);
    const view = render(<StudentPage/>);
    expect(screen.getByRole("status")).toHaveTextContent("Checking");
    expect(api.fetchStudentProfile).not.toHaveBeenCalled();
    auth(null);
    view.rerender(<StudentPage/>);
    expect(screen.getByRole("heading", { name: /Sign in to view/ })).toBeInTheDocument();
    expect(api.fetchStudentRecommendations).not.toHaveBeenCalled();
  });

  it("saves private academic data and retains known zero values", async () => {
    render(<StudentDashboard name="Student A"/>);
    const branch = await screen.findByLabelText("Branch");
    fireEvent.change(branch, { target: { value: "CSE" } });
    fireEvent.change(screen.getByLabelText("Graduation year"), { target: { value: "2027" } });
    fireEvent.change(screen.getByLabelText("CGPA (out of 10)"), { target: { value: "8.5" } });
    fireEvent.change(screen.getByLabelText("Active backlogs"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Technical skills"), { target: { value: "Java, java, SQL" } });
    fireEvent.click(screen.getByRole("button", { name: "Save and refresh matches" }));
    await waitFor(() => expect(api.saveStudentProfile).toHaveBeenCalledWith({ branch: "CSE", graduationYear: 2027, cgpa: 8.5, percentage: null, activeBacklogs: 0, skills: ["Java", "SQL"] }));
    await waitFor(() => expect(api.fetchStudentRecommendations).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("Academic profile saved.")).toBeInTheDocument();
  });

  it("validates inputs and clears only after explicit confirmation", async () => {
    vi.mocked(api.fetchStudentProfile).mockResolvedValue({ ...empty, branch: "ECE", skills: ["Python"] });
    render(<StudentDashboard name="Student A"/>);
    const input = await screen.findByLabelText("CGPA (out of 10)");
    fireEvent.change(input, { target: { value: "11" } });
    fireEvent.click(screen.getByRole("button", { name: "Save and refresh matches" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("CGPA");
    expect(api.saveStudentProfile).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Clear academic profile" }));
    expect(api.clearStudentProfile).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Confirm clear" }));
    await waitFor(() => expect(api.clearStudentProfile).toHaveBeenCalledTimes(1));
    expect(await screen.findByText("Academic profile cleared.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Saved companies (1)" })).toBeInTheDocument();
  });

  it("shows known skill coverage, missing data, correct drive links and selected-year requests", async () => {
    render(<StudentDashboard name="Student A"/>);
    expect(await screen.findByText("50%")).toBeInTheDocument();
    expect(screen.getByText("Not enough skill data")).toBeInTheDocument();
    expect(screen.getByText("No structured academic eligibility criteria have been disclosed.")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "View placement drive" })[0]).toHaveAttribute("href", "/companies/7?tab=placements#drive-5");
    fireEvent.change(screen.getByLabelText("Placement year"), { target: { value: "2026" } });
    await waitFor(() => expect(api.fetchStudentRecommendations).toHaveBeenCalledWith("2026", 0));
    fireEvent.click(await screen.findByRole("button", { name: "Remove Acme Engineering from saved companies" }));
    await waitFor(() => expect(api.removeCompanyBookmark).toHaveBeenCalledWith(7));
    expect(await screen.findByRole("heading", { name: "Saved companies (0)" })).toBeInTheDocument();
  });

  it("toggles bookmarks only after the server confirms each change", async () => {
    render(<CompanyBookmarkButton companyId={7}/>);
    fireEvent.click(await screen.findByRole("button", { name: "Save company" }));
    expect(await screen.findByRole("button", { name: "Saved · Remove" })).toHaveAttribute("aria-pressed", "true");
    expect(api.saveCompanyBookmark).toHaveBeenCalledWith(7);
    fireEvent.click(screen.getByRole("button", { name: "Saved · Remove" }));
    expect(await screen.findByRole("button", { name: "Save company" })).toHaveAttribute("aria-pressed", "false");
    expect(api.removeCompanyBookmark).toHaveBeenCalledWith(7);
  });

  it("remounts the private dashboard and does not retain the previous account's information", async () => {
    vi.mocked(api.fetchStudentProfile).mockResolvedValueOnce({ ...empty, branch: "Private branch" });
    const view = render(<StudentPage/>);
    expect(await screen.findByDisplayValue("Private branch")).toBeInTheDocument();
    auth({ ...user, id: 2, name: "Student B" });
    view.rerender(<StudentPage/>);
    expect(screen.queryByDisplayValue("Private branch")).not.toBeInTheDocument();
    expect(await screen.findByLabelText("Branch")).toHaveValue("");
    expect(api.fetchStudentProfile).toHaveBeenCalledTimes(2);
  });
});
