"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { fetchCompanies, fetchIndustries } from "@/services/companyApi";
import { Company } from "@/types/company";
import { CompanyCard } from "./CompanyCard";
import { CompanySearch } from "./CompanySearch";
import { EmptyState, ErrorState } from "./ErrorState";
import { Loading } from "./Loading";

interface HomeExplorerProps {
  initialCompanies: Company[] | null;
  initialIndustries: string[] | null;
  initialError: string | null;
  showFeaturedSplit?: boolean;
}

export function HomeExplorer({
  initialCompanies,
  initialIndustries,
  initialError,
  showFeaturedSplit = true,
}: HomeExplorerProps) {
  const [companies, setCompanies] = useState<Company[]>(initialCompanies || []);
  const [industries, setIndustries] = useState<string[]>(initialIndustries || []);
  const [loading, setLoading] = useState<boolean>(initialCompanies === null && !initialError);
  const [error, setError] = useState<string | null>(initialError);

  const [query, setQuery] = useState("");
  const [industry, setIndustry] = useState("");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const requestId = useRef(0);

  const loadCompanies = useCallback(
    async (q: string, ind: string, feat: boolean) => {
      const current = ++requestId.current;
      setLoading(true);
      setError(null);
      try {
        const [data, inds] = await Promise.all([
          fetchCompanies({
            q: q || undefined,
            industry: ind || undefined,
            featured: feat ? true : undefined,
          }),
          fetchIndustries().catch(() => null),
        ]);
        if (current !== requestId.current) return;
        setCompanies(data);
        if (Array.isArray(inds)) {
          setIndustries(inds);
        }
      } catch (err) {
        if (current !== requestId.current) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load companies from the backend."
        );
      } finally {
        if (current === requestId.current) setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!hasInteracted) return;
    requestId.current++;
    const timer = window.setTimeout(() => {
      void loadCompanies(query, industry, featuredOnly);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query, industry, featuredOnly, hasInteracted, loadCompanies]);

  const handleQueryChange = (val: string) => {
    setHasInteracted(true);
    setQuery(val);
  };

  const handleIndustryChange = (val: string) => {
    setHasInteracted(true);
    setIndustry(val);
  };

  const handleFeaturedChange = (val: boolean) => {
    setHasInteracted(true);
    setFeaturedOnly(val);
  };

  const handleReset = () => {
    setHasInteracted(true);
    setQuery("");
    setIndustry("");
    setFeaturedOnly(false);
  };

  const featuredCompanies = showFeaturedSplit
    ? companies.filter((c) => c.featured)
    : [];

  return (
    <div className="space-y-8">
      <CompanySearch
        query={query}
        onQueryChange={handleQueryChange}
        industry={industry}
        onIndustryChange={handleIndustryChange}
        industries={industries}
        featuredOnly={featuredOnly}
        onFeaturedOnlyChange={handleFeaturedChange}
        onReset={handleReset}
      />

      {loading ? (
        <Loading label="Loading companies..." cards={6} />
      ) : error ? (
        <ErrorState
          title="Could not load companies"
          message={error}
          onRetry={() => void loadCompanies(query, industry, featuredOnly)}
        />
      ) : companies.length === 0 ? (
        <EmptyState
          title={
            query || industry || featuredOnly
              ? "No companies match your filters"
              : "No companies have been published yet"
          }
          description={
            query || industry || featuredOnly
              ? "Try adjusting your search keywords or clearing the industry filter."
              : "Administrators can add campus recruiting companies from the Admin Dashboard once signed in."
          }
          action={
            query || industry || featuredOnly ? (
              <button
                type="button"
                onClick={handleReset}
                className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                Reset Filters
              </button>
            ) : (
              <Link
                href="/companies"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:opacity-90"
              >
                Refresh Directory
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-10">
          {showFeaturedSplit &&
            featuredCompanies.length > 0 &&
            !query &&
            !industry &&
            !featuredOnly && (
              <section aria-labelledby="featured-companies-heading">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2
                    id="featured-companies-heading"
                    className="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]"
                  >
                    <Sparkles className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
                    Featured Companies
                  </h2>
                  <Link
                    href="/companies"
                    className="text-sm font-semibold text-[var(--accent)] hover:underline"
                  >
                    View all
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {featuredCompanies.map((company) => (
                    <CompanyCard key={`featured-${company.id}`} company={company} />
                  ))}
                </div>
              </section>
            )}

          <section aria-labelledby="company-directory-heading">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2
                id="company-directory-heading"
                className="text-xl font-bold text-[var(--text-primary)]"
              >
                {query || industry || featuredOnly
                  ? `Matching Companies (${companies.length})`
                  : `All Recruiting Companies (${companies.length})`}
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {companies.map((company) => (
                <CompanyCard key={company.id} company={company} />
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
