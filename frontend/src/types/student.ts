import type { RoleMatch } from "./placementSearch";
import type { Company } from "./company";

export interface StudentProfile {
  branch: string | null;
  graduationYear: number | null;
  cgpa: number | null;
  percentage: number | null;
  activeBacklogs: number | null;
  skills: string[];
}

export type SavedCompany = Pick<Company, "id" | "name" | "industry" | "headquarters" | "logoUrl" | "hasUploadedLogo">;
export type EligibilityStatus = "MEETS_LISTED_CRITERIA" | "REVIEW_REQUIRED" | "NOT_ELIGIBLE";
export interface StudentRecommendation {
  role: RoleMatch;
  eligibilityStatus: EligibilityStatus;
  reasons: string[];
  skillMatchPercent: number | null;
  matchedSkills: string[];
  skillsToReview: string[];
}
export interface StudentRecommendations {
  availableYears: number[];
  placementYear: number | null;
  items: StudentRecommendation[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  meetsCriteriaCount: number;
  reviewRequiredCount: number;
  notEligibleCount: number;
}
