"use client";

import React, { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { Company, CompanyFormPayload } from "@/types/company";

interface CompanyFormProps {
  initial?: Company;
  submitLabel: string;
  onSubmit: (payload: CompanyFormPayload) => Promise<void>;
  fieldErrors?: Record<string, string> | null;
}

export function CompanyForm({
  initial,
  submitLabel,
  onSubmit,
  fieldErrors,
}: CompanyFormProps) {
  const [form, setForm] = useState<CompanyFormPayload>({
    name: initial?.name || "",
    logoUrl: initial?.logoUrl || "",
    industry: initial?.industry || "",
    headquarters: initial?.headquarters || "",
    website: initial?.website || "",
    description: initial?.description || "",
    jobRoles: initial?.jobRoles || "",
    recruitmentProcess: initial?.recruitmentProcess || "",
    eligibilityCriteria: initial?.eligibilityCriteria || "",
    requiredSkills: initial?.requiredSkills || "",
    preparationInfo: initial?.preparationInfo || "",
    salaryInfo: initial?.salaryInfo || "",
    featured: initial?.featured || false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const update = <K extends keyof CompanyFormPayload>(
    key: K,
    value: CompanyFormPayload[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!form.name.trim() || !form.industry.trim() || !form.headquarters.trim() || !form.description.trim()) {
      setLocalError("Company name, industry, headquarters, and description are required.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Failed to save company.");
    } finally {
      setSubmitting(false);
    }
  };

  const errFor = (field: string) => fieldErrors?.[field];

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6" noValidate>
      {localError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-600 dark:text-rose-400"
        >
          {localError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="company-name" className="mb-1.5 block text-sm font-semibold">
            Company Name <span className="text-rose-500">*</span>
          </label>
          <input
            id="company-name"
            type="text"
            required
            aria-invalid={Boolean(errFor("name"))}
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            placeholder="e.g., Acme Software Systems"
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
          {errFor("name") && <p className="mt-1 text-xs text-rose-500">{errFor("name")}</p>}
        </div>

        <div>
          <label htmlFor="company-industry" className="mb-1.5 block text-sm font-semibold">
            Industry <span className="text-rose-500">*</span>
          </label>
          <input
            id="company-industry"
            type="text"
            required
            aria-invalid={Boolean(errFor("industry"))}
            value={form.industry}
            onChange={(e) => update("industry", e.target.value)}
            placeholder="e.g., Cloud Infrastructure, FinTech"
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
          {errFor("industry") && (
            <p className="mt-1 text-xs text-rose-500">{errFor("industry")}</p>
          )}
        </div>

        <div>
          <label htmlFor="company-hq" className="mb-1.5 block text-sm font-semibold">
            Headquarters <span className="text-rose-500">*</span>
          </label>
          <input
            id="company-hq"
            type="text"
            required
            aria-invalid={Boolean(errFor("headquarters"))}
            value={form.headquarters}
            onChange={(e) => update("headquarters", e.target.value)}
            placeholder="e.g., Bengaluru, India"
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
          {errFor("headquarters") && (
            <p className="mt-1 text-xs text-rose-500">{errFor("headquarters")}</p>
          )}
        </div>

        <div>
          <label htmlFor="company-website" className="mb-1.5 block text-sm font-semibold">
            Official Website
          </label>
          <input
            id="company-website"
            type="url"
            aria-invalid={Boolean(errFor("website"))}
            value={form.website}
            onChange={(e) => update("website", e.target.value)}
            placeholder="https://company.example.com"
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
          {errFor("website") && (
            <p className="mt-1 text-xs text-rose-500">{errFor("website")}</p>
          )}
        </div>

        <div>
          <label htmlFor="company-logo" className="mb-1.5 block text-sm font-semibold">
            Logo URL
          </label>
          <input
            id="company-logo"
            type="url"
            aria-invalid={Boolean(errFor("logoUrl"))}
            value={form.logoUrl}
            onChange={(e) => update("logoUrl", e.target.value)}
            placeholder="https://company.example.com/logo.png"
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
          {errFor("logoUrl") && (
            <p className="mt-1 text-xs text-rose-500">{errFor("logoUrl")}</p>
          )}
        </div>

        <div>
          <label htmlFor="company-salary" className="mb-1.5 block text-sm font-semibold">
            Compensation / Package (Optional)
          </label>
          <input
            id="company-salary"
            type="text"
            aria-invalid={Boolean(errFor("salaryInfo"))}
            value={form.salaryInfo}
            onChange={(e) => update("salaryInfo", e.target.value)}
            placeholder="Leave blank if not disclosed"
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>
      </div>

      <div>
        <label htmlFor="company-description" className="mb-1.5 block text-sm font-semibold">
          Company Overview <span className="text-rose-500">*</span>
        </label>
        <textarea
          id="company-description"
          rows={4}
          required
          aria-invalid={Boolean(errFor("description"))}
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
          placeholder="Describe the company's mission, products, engineering culture, and campus hiring focus."
          className="neu-input w-full px-3.5 py-2.5 text-sm"
        />
        {errFor("description") && (
          <p className="mt-1 text-xs text-rose-500">{errFor("description")}</p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="company-roles" className="mb-1.5 block text-sm font-semibold">
            Job Roles Offered
          </label>
          <textarea
            id="company-roles"
            rows={3}
            value={form.jobRoles}
            onChange={(e) => update("jobRoles", e.target.value)}
            placeholder="e.g., Software Development Engineer, Data Analyst"
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label htmlFor="company-skills" className="mb-1.5 block text-sm font-semibold">
            Required Technical Skills
          </label>
          <textarea
            id="company-skills"
            rows={3}
            value={form.requiredSkills}
            onChange={(e) => update("requiredSkills", e.target.value)}
            placeholder="e.g., Data Structures, Java, SQL, React, System Design"
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label htmlFor="company-process" className="mb-1.5 block text-sm font-semibold">
            Recruitment Process &amp; Stages
          </label>
          <textarea
            id="company-process"
            rows={4}
            value={form.recruitmentProcess}
            onChange={(e) => update("recruitmentProcess", e.target.value)}
            placeholder="Outline assessment rounds, technical interviews, and HR rounds."
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label htmlFor="company-eligibility" className="mb-1.5 block text-sm font-semibold">
            Eligibility Criteria
          </label>
          <textarea
            id="company-eligibility"
            rows={4}
            value={form.eligibilityCriteria}
            onChange={(e) => update("eligibilityCriteria", e.target.value)}
            placeholder="Specify eligible branches, degree requirements, or CGPA thresholds if provided."
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>
      </div>

      <div>
        <label htmlFor="company-prep" className="mb-1.5 block text-sm font-semibold">
          Placement Preparation Guidance
        </label>
        <textarea
          id="company-prep"
          rows={4}
          value={form.preparationInfo}
          onChange={(e) => update("preparationInfo", e.target.value)}
          placeholder="Recommended preparation focus areas, CS fundamentals, and project expectations."
          className="neu-input w-full px-3.5 py-2.5 text-sm"
        />
      </div>

      <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-sm font-semibold">
        <input
          type="checkbox"
          checked={form.featured}
          onChange={(e) => update("featured", e.target.checked)}
          className="h-4 w-4 rounded"
        />
        Feature this company on the ComCon Home page
      </label>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {submitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
