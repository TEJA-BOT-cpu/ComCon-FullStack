import React from "react";
import Link from "next/link";
import { ArrowRight, Building2, MapPin, MessageSquare, Sparkles } from "lucide-react";
import { Company } from "@/types/company";
import { resolveCompanyLogo } from "@/lib/companyLogo";

export function CompanyCard({ company }: { company: Company }) {
  const initials = company.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  return (
    <article className="neu-card flex flex-col justify-between p-5 hover:-translate-y-0.5 hover:border-[var(--accent)]/40">
      <div>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            {resolveCompanyLogo(company) ? (
              <img
                src={resolveCompanyLogo(company) || undefined}
                alt={`${company.name} logo`}
                className="h-12 w-12 shrink-0 rounded-xl border border-[var(--border-subtle)] bg-white object-contain p-1.5"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-sm font-bold text-[var(--accent)]"
              >
                {initials || <Building2 className="h-5 w-5" />}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="truncate text-base font-bold text-[var(--text-primary)]">
                {company.name}
              </h3>
              <p className="truncate text-xs font-medium text-[var(--accent)]">
                {company.industry}
              </p>
            </div>
          </div>

          {company.featured && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Featured
            </span>
          )}
        </div>

        <div className="mb-3 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{company.headquarters}</span>
        </div>

        <p className="line-clamp-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          {company.description}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          {company.alumniExperienceCount}{" "}
          {company.alumniExperienceCount === 1 ? "experience" : "experiences"}
        </span>

        <Link
          href={`/companies/${company.id}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
        >
          View Company
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
