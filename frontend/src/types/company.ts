export interface Company {
  id: number;
  name: string;
  logoUrl: string | null;
  hasUploadedLogo?: boolean;
  industry: string;
  headquarters: string;
  website: string | null;
  description: string;
  jobRoles: string | null;
  recruitmentProcess: string | null;
  eligibilityCriteria: string | null;
  requiredSkills: string | null;
  preparationInfo: string | null;
  salaryInfo: string | null;
  featured: boolean;
  alumniExperienceCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyFormPayload {
  name: string;
  logoUrl: string;
  industry: string;
  headquarters: string;
  website: string;
  description: string;
  jobRoles: string;
  recruitmentProcess: string;
  eligibilityCriteria: string;
  requiredSkills: string;
  preparationInfo: string;
  salaryInfo: string;
  featured: boolean;
}
