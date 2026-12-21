"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Edit, ExternalLink, PlusCircle, Search, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState, ErrorState } from "@/components/ErrorState";
import { useToast } from "@/components/ToastProvider";
import { deleteCompany, fetchCompanies } from "@/services/companyApi";
import { Company } from "@/types/company";

export default function AdminCompaniesPage() {
  const { showToast } = useToast();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [targetToDelete, setTargetToDelete] = useState<Company | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCompanies = useCallback(async (query?: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCompanies({ q: query || undefined });
      setCompanies(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load companies."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCompanies(search);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [search, loadCompanies]);

  const handleConfirmDelete = async () => {
    if (!targetToDelete) return;
    setDeleting(true);
    try {
      await deleteCompany(targetToDelete.id);
      setCompanies((prev) => prev.filter((c) => c.id !== targetToDelete.id));
      showToast("success", `Deleted "${targetToDelete.name}".`);
      setTargetToDelete(null);
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to delete company."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
            Manage Companies
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Create, inspect, update, and delete company records.
          </p>
        </div>

        <Link
          href="/admin/companies/create"
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Add Company
        </Link>
      </div>

      <div className="neu-card p-4">
        <div className="relative">
          <label htmlFor="admin-company-search" className="visually-hidden">
            Search companies
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            id="admin-company-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search companies by name, industry, or headquarters..."
            className="neu-input w-full py-2.5 pl-10 pr-4 text-sm"
          />
        </div>
      </div>

      {loading ? (
        <div className="neu-card h-64 animate-pulse p-6" />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => void loadCompanies(search)}
        />
      ) : companies.length === 0 ? (
        <EmptyState
          title="No companies found"
          description={
            search
              ? "No companies matched your search query."
              : "Add your first company to populate the placement directory."
          }
        />
      ) : (
        <div className="neu-card overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <caption className="visually-hidden">
              Managed companies table
            </caption>
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs uppercase tracking-wider text-[var(--text-muted)]">
              <tr>
                <th scope="col" className="px-5 py-3.5 font-bold">
                  Company
                </th>
                <th scope="col" className="px-5 py-3.5 font-bold">
                  Industry
                </th>
                <th scope="col" className="px-5 py-3.5 font-bold">
                  Headquarters
                </th>
                <th scope="col" className="px-5 py-3.5 font-bold">
                  Experiences
                </th>
                <th scope="col" className="px-5 py-3.5 font-bold text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {companies.map((company) => (
                <tr key={company.id} className="hover:bg-[var(--bg-subtle)]/50">
                  <td className="px-5 py-4 font-bold text-[var(--text-primary)]">
                    {company.name}
                    {company.featured && (
                      <span className="ml-2 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--accent)]">
                        Featured
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-[var(--text-secondary)]">
                    {company.industry}
                  </td>
                  <td className="px-5 py-4 text-[var(--text-secondary)]">
                    {company.headquarters}
                  </td>
                  <td className="px-5 py-4 text-[var(--text-secondary)]">
                    {company.alumniExperienceCount}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/companies/${company.id}`}
                        aria-label={`View ${company.name}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        View
                      </Link>
                      <Link
                        href={`/admin/companies/${company.id}/edit`}
                        aria-label={`Edit ${company.name}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                      >
                        <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setTargetToDelete(company)}
                        aria-label={`Delete ${company.name}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(targetToDelete)}
        title="Delete Company"
        description={
          targetToDelete
            ? `Are you sure you want to delete "${targetToDelete.name}"? This also removes its associated alumni experiences.`
            : ""
        }
        confirmLabel="Delete Company"
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setTargetToDelete(null)}
      />
    </div>
  );
}
