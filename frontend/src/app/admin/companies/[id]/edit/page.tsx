"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CompanyForm } from "@/components/CompanyForm";
import { ErrorState } from "@/components/ErrorState";
import { useToast } from "@/components/ToastProvider";
import { ApiRequestError } from "@/services/apiClient";
import { fetchCompanyById, updateCompany } from "@/services/companyApi";
import { Company, CompanyFormPayload } from "@/types/company";

export default function EditCompanyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { showToast } = useToast();

  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string> | null>(
    null
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCompanyById(id);
      setCompany(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load company.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    fetchCompanyById(id)
      .then((data) => {
        if (active) {
          setCompany(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load company.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleUpdate = async (payload: CompanyFormPayload) => {
    setFieldErrors(null);
    try {
      const updated = await updateCompany(id, payload);
      showToast("success", `Updated "${updated.name}".`);
      router.push("/admin/companies");
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setFieldErrors(err.fieldErrors || null);
      }
      throw err;
    }
  };

  if (loading) {
    return <div className="neu-card h-96 animate-pulse p-6" />;
  }

  if (error || !company) {
    return (
      <ErrorState
        title="Could not load company"
        message={error || "Company not found."}
        onRetry={() => void load()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/companies"
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Manage Companies
        </Link>
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
          Edit {company.name}
        </h1>
      </div>

      <div className="neu-card p-6">
        <CompanyForm
          initial={company}
          submitLabel="Save Changes"
          onSubmit={handleUpdate}
          fieldErrors={fieldErrors}
        />
      </div>
    </div>
  );
}
