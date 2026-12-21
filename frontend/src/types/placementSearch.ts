import { EmploymentType } from "./placement";

export type PlacementSearchFilters = {
  q: string; industry: string; role: string; location: string; placementYear: string;
  employmentType: string; minCtc: string; maxCtc: string; skills: string; branch: string;
  cgpa: string; backlogs: string; graduationYear: string; percentage: string;
};
export const emptyPlacementFilters: PlacementSearchFilters = {
  q: "", industry: "", role: "", location: "", placementYear: "", employmentType: "",
  minCtc: "", maxCtc: "", skills: "", branch: "", cgpa: "", backlogs: "", graduationYear: "", percentage: "",
};
export interface RoleMatch {
  companyId: number; companyName: string; industry: string; headquarters: string;
  driveId: number; driveTitle: string; placementYear: number; driveDate: string | null;
  roleId: number; roleTitle: string; employmentType: EmploymentType; location: string | null;
  annualCtcInr: number | null; monthlyStipendInr: number | null;
  minimumCgpa: number | null; maxActiveBacklogs: number | null; graduationYear: number | null;
  minimumPercentage: number | null; additionalRequirements: string | null;
  skills: string[]; eligibleBranches: string[];
}
export interface PlacementSearchResponse {
  items: RoleMatch[]; page: number; size: number; totalElements: number; totalPages: number;
}

/** Mirror the server's range rules. Keep numeric input as decimal text for exact API serialization. */
export function validatePlacementSearch(filters: PlacementSearchFilters): string | null {
  const valid = (value: string, min: number, max: number, integer: boolean) =>
    value === "" || (integer ? /^\d+$/ : /^\d+(\.\d{1,2})?$/).test(value) && Number(value) >= min && Number(value) <= max;
  if (![filters.placementYear, filters.graduationYear].every(v => valid(v, 1990, 2100, true)))
    return "Placement year and graduation year must be between 1990 and 2100.";
  if (![filters.minCtc, filters.maxCtc].every(v => valid(v, 0, 9999999999.99, false)))
    return "Enter non-negative annual CTC in rupees, with at most two decimal places.";
  if (filters.minCtc && filters.maxCtc && Number(filters.minCtc) > Number(filters.maxCtc))
    return "Minimum CTC cannot exceed maximum CTC.";
  if (!valid(filters.cgpa, 0, 10, false) || !valid(filters.percentage, 0, 100, false) || !valid(filters.backlogs, 0, 2147483647, true))
    return "CGPA must be 0–10, percentage 0–100 and active backlogs a non-negative whole number.";
  const skills = [...new Set(filters.skills.split(",").map(v => v.trim().toLowerCase()).filter(Boolean))];
  if (skills.length > 20 || skills.some(s => s.length > 100)) return "Enter at most 20 distinct skills (100 characters each).";
  return null;
}
