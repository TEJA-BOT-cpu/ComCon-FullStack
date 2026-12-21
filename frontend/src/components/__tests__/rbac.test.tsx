import React from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminLayout from "@/app/admin/layout";
import { CompanyCard } from "@/components/CompanyCard";
import { NavBar } from "@/components/NavBar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ToastProvider } from "@/components/ToastProvider";
import { AuthContext, AuthContextValue } from "@/components/AuthProvider";
import * as authApi from "@/services/authApi";
import { AuthUser } from "@/types/user";

const mockReplace = vi.fn();
const mockPush = vi.fn();
const mockRouter = { replace: mockReplace, push: mockPush };

vi.mock("next/navigation", () => ({
  useRouter: () => mockRouter,
  usePathname: () => "/admin",
}));

vi.mock("@/services/authApi", () => ({
  fetchCurrentUser: vi.fn(),
  logoutSession: vi.fn(),
}));

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation(() => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })),
});

function renderWithProviders(
  ui: React.ReactElement,
  authValue: AuthContextValue
) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthContext.Provider value={authValue}>{ui}</AuthContext.Provider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe("ComCon Frontend RBAC & UI", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const adminA: AuthUser = {
    id: 1,
    name: "Admin Alice",
    email: "admin.alice@college.edu",
    profileImage: null,
    role: "ADMIN",
  };

  const userB: AuthUser = {
    id: 2,
    name: "Student Bob",
    email: "student.bob@college.edu",
    profileImage: null,
    role: "USER",
  };

  const userC: AuthUser = {
    id: 3,
    name: "Student Carol",
    email: "student.carol@college.edu",
    profileImage: null,
    role: "USER",
  };

  it("hides Admin Dashboard link in NavBar for visitors and both USER accounts, shows only for ADMIN", () => {
    const baseAuth: AuthContextValue = {
      user: null,
      loading: false,
      error: null,
      refreshUser: vi.fn(),
      logout: vi.fn(),
    };

    const { unmount } = renderWithProviders(<NavBar />, baseAuth);
    expect(screen.queryByText(/Admin Dashboard/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Sign in with Google/i)).toBeInTheDocument();
    unmount();

    for (const normalUser of [userB, userC]) {
      const { unmount: unmountUser } = renderWithProviders(<NavBar />, {
        ...baseAuth,
        user: normalUser,
      });
      expect(screen.queryByText(/Admin Dashboard/i)).not.toBeInTheDocument();
      expect(screen.getByText(normalUser.name)).toBeInTheDocument();
      unmountUser();
    }

    renderWithProviders(<NavBar />, { ...baseAuth, user: adminA });
    expect(screen.getByText(/Admin Dashboard/i)).toBeInTheDocument();
  });

  it("prevents flashing admin content while loading and redirects USER and unauthenticated visitors", async () => {
    let resolvePending!: (value: AuthUser | null) => void;
    vi.mocked(authApi.fetchCurrentUser).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePending = resolve;
        })
    );

    const authValue: AuthContextValue = {
      user: null,
      loading: false,
      error: null,
      refreshUser: vi.fn(),
      logout: vi.fn(),
    };

    const { unmount } = renderWithProviders(
      <AdminLayout>
        <div>SECRET ADMIN CONSOLE</div>
      </AdminLayout>,
      authValue
    );

    expect(
      screen.getByText(/Verifying administrator access/i)
    ).toBeInTheDocument();
    expect(screen.queryByText("SECRET ADMIN CONSOLE")).not.toBeInTheDocument();

    // Resolve as USER B -> must redirect and never render admin content
    resolvePending(userB);
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/");
    });
    expect(screen.queryByText("SECRET ADMIN CONSOLE")).not.toBeInTheDocument();
    unmount();

    // Unauthenticated visitor -> must redirect and never render admin content
    mockReplace.mockClear();
    vi.mocked(authApi.fetchCurrentUser).mockResolvedValueOnce(null);
    renderWithProviders(
      <AdminLayout>
        <div>SECRET ADMIN CONSOLE</div>
      </AdminLayout>,
      authValue
    );
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/");
    });
    expect(screen.queryByText("SECRET ADMIN CONSOLE")).not.toBeInTheDocument();
  });

  it("renders AdminLayout and nested content only when /api/auth/me confirms ADMIN", async () => {
    vi.mocked(authApi.fetchCurrentUser).mockResolvedValueOnce(adminA);

    renderWithProviders(
      <AdminLayout>
        <div>SECRET ADMIN CONSOLE</div>
      </AdminLayout>,
      {
        user: adminA,
        loading: false,
        error: null,
        refreshUser: vi.fn(),
        logout: vi.fn(),
      }
    );

    await waitFor(() => {
      expect(screen.getByText("SECRET ADMIN CONSOLE")).toBeInTheDocument();
    });
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("renders CompanyCard with company metadata and detail link", () => {
    render(
      <CompanyCard
        company={{
          id: 42,
          name: "Acme Engineering",
          logoUrl: null,
          industry: "Cloud Software",
          headquarters: "Bengaluru, India",
          website: "https://acme.example.com",
          description: "Builds distributed cloud services.",
          jobRoles: "SDE",
          recruitmentProcess: "OA + 2 Technical",
          eligibilityCriteria: "B.Tech CSE",
          requiredSkills: "Java, SQL",
          preparationInfo: "DSA",
          salaryInfo: null,
          featured: true,
          alumniExperienceCount: 3,
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        }}
      />
    );

    expect(screen.getByText("Acme Engineering")).toBeInTheDocument();
    expect(screen.getByText("Cloud Software")).toBeInTheDocument();
    expect(screen.getByText("Bengaluru, India")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View Company/i })).toHaveAttribute(
      "href",
      "/companies/42"
    );
  });
});
