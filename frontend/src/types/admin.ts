import { AlumniExperience } from "./alumni";
import { Company } from "./company";

export interface AdminDashboardStats {
  totalCompanies: number;
  totalUsers: number;
  totalAlumniExperiences: number;
  totalAdmins: number;
  recentCompanies: Company[];
  recentExperiences: AlumniExperience[];
}
