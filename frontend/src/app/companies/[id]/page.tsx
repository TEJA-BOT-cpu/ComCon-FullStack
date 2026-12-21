import React from "react";
import Link from "next/link";
import { CompanyDetailsClient } from "@/components/CompanyDetailsClient";
import { ErrorState } from "@/components/ErrorState";
import { fetchCompanyExperiencesServer } from "@/services/alumniApi";
import { fetchCompanyByIdServer } from "@/services/companyApi";

import { fetchPlacementProfileServer, fetchPlacementDrivesServer } from "@/services/placementApi";

export const dynamic = "force-dynamic";

export default async function CompanyDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;

  const [companyRes, expRes, profileRes, drivesRes] = await Promise.all([
    fetchCompanyByIdServer(id),
    fetchCompanyExperiencesServer(id),
    fetchPlacementProfileServer(id),
    fetchPlacementDrivesServer(id),
  ]);

  if (companyRes.status === 404) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <ErrorState
          title="Company not found"
          message="The requested company record does not exist or may have been removed."
        />
        <div className="mt-6 text-center">
          <Link
            href="/companies"
            className="inline-flex rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            Back to Company Directory
          </Link>
        </div>
      </div>
    );
  }

  if (!companyRes.data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <ErrorState
          title="Unable to load company details"
          message={companyRes.error || "The backend service is currently unavailable."}
        />
      </div>
    );
  }

  return (
    <CompanyDetailsClient
      company={companyRes.data}
      initialTab={tab === "placements" ? "placements" : "overview"}
      initialExperiences={expRes.data || []}
      placementProfile={profileRes.data}
      placementDrives={drivesRes.data || []}
      placementError={drivesRes.error}
    />
  );
}
