export type UserRole = "USER" | "ADMIN";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  profileImage: string | null;
  role: UserRole;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  profileImage: string | null;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}
