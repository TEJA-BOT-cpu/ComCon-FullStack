import React from "react";
import { HomeExplorer } from "@/components/HomeExplorer";
import {
  fetchCompaniesServer,
  fetchIndustriesServer,
} from "@/services/companyApi";

export const dynamic = "force-dynamic";

export default async function CompaniesPage() {
  const [companiesRes, industriesRes] = await Promise.all([
    fetchCompaniesServer(),
    fetchIndustriesServer(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Company Directory
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
          Search and filter campus recruiting organizations by industry, location,
          required skills, and open roles.
        </p>
      </header>

      <HomeExplorer
        initialCompanies={companiesRes.data}
        initialIndustries={industriesRes.data}
        initialError={companiesRes.error}
        showFeaturedSplit={false}
      />
    </div>
  );
}
