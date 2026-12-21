"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  MessageSquareText,
  PlusCircle,
  ShieldCheck,
  Users,
} from "lucide-react";
import { EmptyState, ErrorState } from "@/components/ErrorState";
import { fetchAdminStats } from "@/services/adminApi";
import { AdminDashboardStats } from "@/types/admin";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminStats();
      setStats(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load dashboard statistics."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminStats()
      .then((data) => {
        if (active) {
          setStats(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load dashboard statistics."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="neu-card h-28 animate-pulse p-5" />
          ))}
        </div>
        <div className="neu-card h-64 animate-pulse p-6" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <ErrorState
        title="Unable to load dashboard"
        message={error || "Unexpected error loading statistics."}
        onRetry={() => void load()}
      />
    );
  }

  const statCards = [
    {
      label: "Total Companies",
      value: stats.totalCompanies,
      icon: Building2,
      href: "/admin/companies",
    },
    {
      label: "Registered Users",
      value: stats.totalUsers,
      icon: Users,
      href: "/admin/users",
    },
    {
      label: "Alumni Experiences",
      value: stats.totalAlumniExperiences,
      icon: MessageSquareText,
      href: "/admin/alumni-experiences",
    },
    {
      label: "Administrators",
      value: stats.totalAdmins,
      icon: ShieldCheck,
      href: "/admin/users",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Live placement platform metrics from PostgreSQL.
          </p>
        </div>

        <Link href="/analytics" className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]">
          View placement analytics
        </Link>

        <Link
          href="/admin/companies/create"
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[var(--accent-hover)]"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Add Company
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="neu-card p-5 hover:-translate-y-0.5 hover:border-[var(--accent)]/40"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {card.label}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-[var(--text-primary)]">
                {card.value}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="neu-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Recently Added Companies
            </h2>
            <Link
              href="/admin/companies"
              className="text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              Manage all
            </Link>
          </div>

          {stats.recentCompanies.length === 0 ? (
            <EmptyState
              title="No companies added yet"
              description="Create your first recruiting company to display it here."
            />
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {stats.recentCompanies.map((company) => (
                <li
                  key={company.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/companies/${company.id}`}
                      className="block truncate text-sm font-bold text-[var(--text-primary)] hover:text-[var(--accent)]"
                    >
                      {company.name}
                    </Link>
                    <p className="truncate text-xs text-[var(--text-secondary)]">
                      {company.industry} • {company.headquarters}
                    </p>
                  </div>
                  <Link
                    href={`/admin/companies/${company.id}/edit`}
                    className="shrink-0 rounded-lg border border-[var(--border-subtle)] px-3 py-1 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                  >
                    Edit
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="neu-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Recent Alumni Submissions
            </h2>
            <Link
              href="/admin/alumni-experiences"
              className="text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              Moderate all
            </Link>
          </div>

          {stats.recentExperiences.length === 0 ? (
            <EmptyState
              title="No alumni submissions yet"
              description="Submitted alumni experiences will appear here automatically."
            />
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {stats.recentExperiences.map((exp) => (
                <li key={exp.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                      {exp.companyName} — {exp.jobRole}
                    </p>
                    <span className="shrink-0 text-xs font-semibold text-[var(--accent)]">
                      {exp.rating}/5
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    By {exp.authorName} • {exp.department} •{" "}
                    {new Date(exp.createdAt).toLocaleDateString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
