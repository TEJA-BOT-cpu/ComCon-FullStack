"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CompanyWizard } from "@/components/CompanyWizard";
import { useToast } from "@/components/ToastProvider";

export default function CreateCompanyPage() {
  const router = useRouter();
  const { showToast } = useToast();
  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/companies" className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><ArrowLeft size={16}/> Back to Manage Companies</Link>
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">Add Company</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">Publish a company profile and its year-specific placement drives.</p>
      </div>
      <CompanyWizard onSaved={name => { showToast("success", `Company "${name}" created successfully.`); router.push("/admin/companies"); }}/>
    </div>
  );
}
