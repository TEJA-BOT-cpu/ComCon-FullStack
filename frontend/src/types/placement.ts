export type EmploymentType = "FULL_TIME" | "INTERNSHIP" | "INTERNSHIP_WITH_PPO" | "CONTRACT" | "OTHER";
export type Difficulty = "EASY" | "MEDIUM" | "HARD";

export interface PlacementProfileRequest {
  foundedYear: number | null;
  companySize: string | null;
  careersUrl: string | null;
}
export interface PlacementProfile extends PlacementProfileRequest {
  companyId: number;
}
export interface Eligibility {
  branches: string[];
  minimumCgpa: number | null;
  graduationYear: number | null;
  maxActiveBacklogs: number | null;
  minimumPercentage: number | null;
  additionalRequirements: string | null;
}
export interface RecruitmentRound {
  name: string;
  roundType: string;
  durationMinutes: number | null;
  difficulty: Difficulty | null;
  description: string | null;
}
export interface PlacementRecord {
  appliedCount: number;
  shortlistedCount: number;
  selectedCount: number;
}
export interface PlacementRoleRequest {
  title: string;
  employmentType: EmploymentType;
  location: string | null;
  description: string | null;
  annualCtcInr: number | null;
  annualBaseSalaryInr: number | null;
  joiningBonusInr: number | null;
  monthlyStipendInr: number | null;
  preparationGuidance: string | null;
  skills: string[];
  eligibility: Eligibility | null;
  rounds: RecruitmentRound[];
  placementRecord: PlacementRecord | null;
}
export interface PlacementDriveRequest {
  placementYear: number;
  title: string;
  driveDate: string | null;
  notes: string | null;
  roles: PlacementRoleRequest[];
}
export interface PlacementRole extends PlacementRoleRequest {
  id: number;
  position: number;
  rounds: (RecruitmentRound & { roundNumber: number })[];
}
export interface PlacementDrive extends PlacementDriveRequest {
  id: number;
  companyId: number;
  roles: PlacementRole[];
}

export const employmentLabels: Record<EmploymentType, string> = {
  FULL_TIME: "Full-time",
  INTERNSHIP: "Internship",
  INTERNSHIP_WITH_PPO: "Internship with PPO",
  CONTRACT: "Contract",
  OTHER: "Other",
};
