"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CompanyForm } from "@/components/CompanyForm";
import { useToast } from "@/components/ToastProvider";
import { ApiRequestError } from "@/services/apiClient";
import { createCompany } from "@/services/companyApi";
import { CompanyFormPayload } from "@/types/company";

export default function CreateCompanyPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string> | null>(
    null
  );

  const handleCreate = async (payload: CompanyFormPayload) => {
    setFieldErrors(null);
    try {
      const created = await createCompany(payload);
      showToast("success", `Company "${created.name}" created successfully.`);
      router.push("/admin/companies");
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setFieldErrors(err.fieldErrors || null);
      }
      throw err;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/companies"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Manage Companies
          </Link>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
            Add Company
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Publish a new recruiting company profile and placement details.
          </p>
        </div>
      </div>

      <div className="neu-card p-6">
        <CompanyForm
          submitLabel="Create Company"
          onSubmit={handleCreate}
          fieldErrors={fieldErrors}
        />
      </div>
    </div>
  );
}
