export type InterviewDifficulty = "EASY" | "MEDIUM" | "HARD";

export interface AlumniExperience {
  id: number;
  companyId: number;
  companyName: string;
  authorId: number;
  authorName: string;
  authorProfileImage: string | null;
  graduationYear: number;
  department: string;
  jobRole: string;
  placementYear: number;
  interviewDifficulty: InterviewDifficulty;
  recruitmentProcess: string;
  interviewQuestions: string | null;
  preparationStrategy: string | null;
  overallExperience: string;
  adviceForStudents: string | null;
  rating: number;
  verified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAlumniExperiencePayload {
  graduationYear: number;
  department: string;
  jobRole: string;
  placementYear: number;
  interviewDifficulty: InterviewDifficulty;
  recruitmentProcess: string;
  interviewQuestions: string;
  preparationStrategy: string;
  overallExperience: string;
  adviceForStudents: string;
  rating: number;
}
