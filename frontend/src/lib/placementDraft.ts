import { Company, CompanyFormPayload } from "@/types/company";
import { Difficulty, EmploymentType, PlacementDrive, PlacementDriveRequest, PlacementProfile, PlacementProfileRequest, PlacementRole, PlacementRoleRequest } from "@/types/placement";

export type ProfileDraft = { foundedYear: string; companySize: string; careersUrl: string };
export type RoundDraft = { key: string; name: string; roundType: string; durationMinutes: string; difficulty: Difficulty | ""; description: string };
export type RoleDraft = {
  key: string; title: string; employmentType: EmploymentType; location: string; description: string;
  annualCtcInr: string; annualBaseSalaryInr: string; joiningBonusInr: string; monthlyStipendInr: string;
  preparationGuidance: string; skills: string; branches: string; minimumCgpa: string; graduationYear: string;
  maxActiveBacklogs: string; minimumPercentage: string; additionalRequirements: string;
  appliedCount: string; shortlistedCount: string; selectedCount: string; rounds: RoundDraft[];
};
export type DriveDraft = { key: string; placementYear: string; title: string; driveDate: string; notes: string; roles: RoleDraft[] };

let sequence = 0;
const nextKey = () => `new-${++sequence}`;
const str = (value: string | number | null | undefined) => value == null ? "" : String(value);
const nullable = (value: string) => value.trim() || null;
const number = (value: string) => value.trim() === "" ? null : Number(value);
const list = (value: string) => [...new Set(value.split(/[,\n]/).map(s => s.trim()).filter(Boolean))];
export const emptyRound = (): RoundDraft => ({ key: nextKey(), name: "", roundType: "", durationMinutes: "", difficulty: "", description: "" });
export const emptyRole = (): RoleDraft => ({
  key: nextKey(), title: "", employmentType: "FULL_TIME", location: "", description: "",
  annualCtcInr: "", annualBaseSalaryInr: "", joiningBonusInr: "", monthlyStipendInr: "",
  preparationGuidance: "", skills: "", branches: "", minimumCgpa: "", graduationYear: "",
  maxActiveBacklogs: "", minimumPercentage: "", additionalRequirements: "", appliedCount: "",
  shortlistedCount: "", selectedCount: "", rounds: [],
});
export const emptyDrive = (): DriveDraft => ({ key: nextKey(), placementYear: "", title: "", driveDate: "", notes: "", roles: [emptyRole()] });
export const companyDraft = (company?: Company): CompanyFormPayload => ({
  name: str(company?.name), industry: str(company?.industry), headquarters: str(company?.headquarters),
  description: str(company?.description), website: str(company?.website), logoUrl: str(company?.logoUrl),
  jobRoles: str(company?.jobRoles), recruitmentProcess: str(company?.recruitmentProcess), eligibilityCriteria: str(company?.eligibilityCriteria),
  requiredSkills: str(company?.requiredSkills), preparationInfo: str(company?.preparationInfo), salaryInfo: str(company?.salaryInfo),
  featured: company?.featured ?? false,
});
export const profileDraft = (profile?: PlacementProfile): ProfileDraft => ({
  foundedYear: str(profile?.foundedYear), companySize: str(profile?.companySize), careersUrl: str(profile?.careersUrl),
});
export const profileRequest = (p: ProfileDraft): PlacementProfileRequest => ({
  foundedYear: number(p.foundedYear), companySize: nullable(p.companySize), careersUrl: nullable(p.careersUrl),
});
function roleDraft(role: PlacementRole): RoleDraft {
  const e = role.eligibility, p = role.placementRecord;
  return {
    key: `role-${role.id}`, title: role.title, employmentType: role.employmentType, location: str(role.location),
    description: str(role.description), annualCtcInr: str(role.annualCtcInr), annualBaseSalaryInr: str(role.annualBaseSalaryInr),
    joiningBonusInr: str(role.joiningBonusInr), monthlyStipendInr: str(role.monthlyStipendInr), preparationGuidance: str(role.preparationGuidance),
    skills: role.skills.join("\n"), branches: e?.branches.join("\n") ?? "", minimumCgpa: str(e?.minimumCgpa),
    graduationYear: str(e?.graduationYear), maxActiveBacklogs: str(e?.maxActiveBacklogs), minimumPercentage: str(e?.minimumPercentage),
    additionalRequirements: str(e?.additionalRequirements), appliedCount: str(p?.appliedCount), shortlistedCount: str(p?.shortlistedCount),
    selectedCount: str(p?.selectedCount),
    rounds: role.rounds.map(r => ({ key: `round-${r.roundNumber}`, name: r.name, roundType: r.roundType,
      durationMinutes: str(r.durationMinutes), difficulty: r.difficulty ?? "", description: str(r.description) })),
  };
}
export const driveDraft = (drive: PlacementDrive): DriveDraft => ({
  key: `drive-${drive.id}`, placementYear: str(drive.placementYear), title: drive.title, driveDate: str(drive.driveDate),
  notes: str(drive.notes), roles: drive.roles.map(roleDraft),
});
function roleRequest(role: RoleDraft): PlacementRoleRequest {
  const eligibility = {
    branches: list(role.branches), minimumCgpa: number(role.minimumCgpa), graduationYear: number(role.graduationYear),
    maxActiveBacklogs: number(role.maxActiveBacklogs), minimumPercentage: number(role.minimumPercentage),
    additionalRequirements: nullable(role.additionalRequirements),
  };
  const hasEligibility = Object.values(eligibility).some(v => Array.isArray(v) ? v.length > 0 : v !== null);
  const hasRecord = [role.appliedCount, role.shortlistedCount, role.selectedCount].some(v => v !== "");
  return {
    title: role.title.trim(), employmentType: role.employmentType, location: nullable(role.location), description: nullable(role.description),
    annualCtcInr: number(role.annualCtcInr), annualBaseSalaryInr: number(role.annualBaseSalaryInr), joiningBonusInr: number(role.joiningBonusInr),
    monthlyStipendInr: number(role.monthlyStipendInr), preparationGuidance: nullable(role.preparationGuidance), skills: list(role.skills),
    eligibility: hasEligibility ? eligibility : null,
    rounds: role.rounds.map(r => ({ name: r.name.trim(), roundType: r.roundType.trim(), durationMinutes: number(r.durationMinutes),
      difficulty: r.difficulty || null, description: nullable(r.description) })),
    placementRecord: hasRecord ? { appliedCount: Number(role.appliedCount), shortlistedCount: Number(role.shortlistedCount), selectedCount: Number(role.selectedCount) } : null,
  };
}
export const driveRequest = (drive: DriveDraft): PlacementDriveRequest => ({
  placementYear: Number(drive.placementYear), title: drive.title.trim(), driveDate: nullable(drive.driveDate),
  notes: nullable(drive.notes), roles: drive.roles.map(roleRequest),
});

const validNumber = (s: string, min: number, max: number, integer = true, required = false) =>
  s === "" ? !required : (integer ? /^\d+$/ : /^\d+(\.\d{1,2})?$/).test(s) && Number(s) >= min && Number(s) <= max;
function validUrl(s: string) {
  if (!s.trim()) return true;
  try { const u = new URL(s); return /^https?:\/\//.test(s) && !!u.hostname; } catch { return false; }
}
const validList = (s: string) => list(s).length <= 50 && list(s).every(v => v.length <= 100);

export function validateStep(step: number, company: CompanyFormPayload, profile: ProfileDraft, drives: DriveDraft[]): string | null {
  if (step === 0) {
    if (![company.name, company.industry, company.headquarters, company.description].every(v => v.trim())) return "Enter company name, industry, headquarters and overview.";
    const limits: [string, number][] = [[company.name, 200], [company.industry, 150], [company.headquarters, 200], [company.description, 10000],
      [company.logoUrl, 1024], [company.website, 500], [company.salaryInfo, 255], [company.jobRoles, 5000], [company.requiredSkills, 5000],
      [company.eligibilityCriteria, 5000], [company.recruitmentProcess, 10000], [company.preparationInfo, 10000], [profile.companySize, 100], [profile.careersUrl, 500]];
    if (limits.some(([v, max]) => v.length > max)) return "One or more profile fields exceed their length limit.";
    if (![company.logoUrl, company.website, profile.careersUrl].every(validUrl)) return "Website, logo and careers links must be valid http:// or https:// URLs.";
    if (!validNumber(profile.foundedYear, 1800, 2100)) return "Founded year must be between 1800 and 2100.";
  }
  for (const [i, d] of drives.entries()) {
    if (step === 1 && (!d.title.trim() || d.title.length > 200 || !validNumber(d.placementYear, 1990, 2100, true, true) || d.notes.length > 10000 || d.roles.length < 1 || d.roles.length > 30)) return `Drive ${i + 1}: enter a title, year (1990–2100), and at least one role.`;
    for (const [j, r] of d.roles.entries()) {
      const prefix = `${d.title || "Drive " + (i + 1)} / ${r.title || "Role " + (j + 1)}: `;
      if (step === 1) {
        if (!r.title.trim() || r.title.length > 150 || r.location.length > 200 || r.description.length > 10000 || r.preparationGuidance.length > 10000 || !validList(r.skills)) return prefix + "Enter a role title and check text limits (maximum 50 skills of 100 characters).";
        if (![r.annualCtcInr, r.annualBaseSalaryInr, r.joiningBonusInr, r.monthlyStipendInr].every(v => validNumber(v, 0, 9999999999.99, false))) return prefix + "Compensation must be a non-negative amount in INR with at most two decimal places.";
        if (r.annualCtcInr && r.annualBaseSalaryInr && Number(r.annualBaseSalaryInr) > Number(r.annualCtcInr)) return prefix + "Annual base salary cannot exceed annual CTC.";
      }
      if (step === 2 && (!validList(r.branches) || !validNumber(r.minimumCgpa, 0, 10, false) || !validNumber(r.minimumPercentage, 0, 100, false) ||
        !validNumber(r.graduationYear, 1990, 2100) || !validNumber(r.maxActiveBacklogs, 0, 2147483647) || r.additionalRequirements.length > 5000)) return prefix + "Check eligibility: CGPA 0–10, percentage 0–100, graduation year 1990–2100, non-negative backlogs, and up to 50 branches.";
      if (step === 3 && (r.rounds.length > 30 || r.rounds.some(round => !round.name.trim() || round.name.length > 150 || !round.roundType.trim() || round.roundType.length > 100 || !validNumber(round.durationMinutes, 1, 1440) || round.description.length > 5000))) return prefix + "Each round needs a name and type. Duration must be 1–1440 minutes if provided.";
      if (step === 4) {
        const counts = [r.appliedCount, r.shortlistedCount, r.selectedCount];
        if (counts.some(v => v !== "") && (!counts.every(v => validNumber(v, 0, 2147483647, true, true)) || Number(counts[2]) > Number(counts[1]) || Number(counts[1]) > Number(counts[0]))) return prefix + "Leave all counts blank or enter all three: selected ≤ shortlisted ≤ applied.";
      }
    }
  }
  return null;
}
