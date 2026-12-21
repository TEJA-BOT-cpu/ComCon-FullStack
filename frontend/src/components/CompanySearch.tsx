"use client";

import React from "react";
import { Filter, Search, X } from "lucide-react";

interface CompanySearchProps {
  query: string;
  onQueryChange: (val: string) => void;
  industry: string;
  onIndustryChange: (val: string) => void;
  industries: string[];
  featuredOnly?: boolean;
  onFeaturedOnlyChange?: (val: boolean) => void;
  onReset?: () => void;
}

export function CompanySearch({
  query,
  onQueryChange,
  industry,
  onIndustryChange,
  industries,
  featuredOnly,
  onFeaturedOnlyChange,
  onReset,
}: CompanySearchProps) {
  const hasFilters = Boolean(query.trim() || industry || featuredOnly);

  return (
    <div className="neu-card p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <label htmlFor="company-search-input" className="visually-hidden">
            Search companies by name, skill, role, or location
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            id="company-search-input"
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search companies, skills, job roles, or headquarters..."
            className="neu-input w-full py-2.5 pl-10 pr-4 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[180px] flex-1 sm:flex-none">
            <label htmlFor="industry-filter-select" className="visually-hidden">
              Filter by industry
            </label>
            <Filter
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <select
              id="industry-filter-select"
              value={industry}
              onChange={(e) => onIndustryChange(e.target.value)}
              className="neu-input w-full py-2.5 pl-9 pr-8 text-sm"
            >
              <option value="">All Industries</option>
              {industries.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          </div>

          {onFeaturedOnlyChange !== undefined && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={Boolean(featuredOnly)}
                onChange={(e) => onFeaturedOnlyChange(e.target.checked)}
                className="h-4 w-4 rounded"
              />
              Featured only
            </label>
          )}

          {hasFilters && onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
