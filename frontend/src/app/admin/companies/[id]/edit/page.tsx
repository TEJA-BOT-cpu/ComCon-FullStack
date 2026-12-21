"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CompanyWizard } from "@/components/CompanyWizard";
import { ErrorState } from "@/components/ErrorState";
import { useToast } from "@/components/ToastProvider";
import { fetchCompanyById } from "@/services/companyApi";
import { fetchPlacementProfile, fetchPlacementDrives } from "@/services/placementApi";
import { Company } from "@/types/company";
import { PlacementProfile, PlacementDrive } from "@/types/placement";

type LoadResult = { id: string; company: Company; profile: PlacementProfile; drives: PlacementDrive[] } | { id: string; error: string };
export default function EditCompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { showToast } = useToast();
  const [result, setResult] = useState<LoadResult | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([fetchCompanyById(id), fetchPlacementProfile(id), fetchPlacementDrives(id)])
      .then(([company, profile, drives]) => { if (active) setResult({ id, company, profile, drives }); })
      .catch(err => { if (active) setResult({ id, error: err instanceof Error ? err.message : "Failed to load company and placement drives." }); });
    return () => { active = false; };
  }, [id, retry]);
  if (!result || result.id !== id) return <div role="status" className="neu-card p-6 text-sm">Loading company and placement drives…</div>;
  if ("error" in result) return <ErrorState title="Could not load company" message={result.error} onRetry={() => { setResult(null); setRetry(v => v + 1); }}/>;
  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/companies" className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><ArrowLeft size={16}/> Back to Manage Companies</Link>
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">Edit {result.company.name}</h1>
      </div>
      <CompanyWizard key={result.company.id} initialCompany={result.company} initialProfile={result.profile} initialDrives={result.drives}
        onSaved={name => { showToast("success", `Updated "${name}".`); router.push("/admin/companies"); }}/>
    </div>
  );
}
