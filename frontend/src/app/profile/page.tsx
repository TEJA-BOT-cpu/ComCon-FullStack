"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Mail, Shield, Star, User as UserIcon } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/ErrorState";
import { useAuth } from "@/hooks/useAuth";
import { getGoogleSignInUrl } from "@/lib/env";
import { fetchMyExperiences } from "@/services/alumniApi";
import { AlumniExperience } from "@/types/alumni";

export default function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const [experiences, setExperiences] = useState<AlumniExperience[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<number | null>(null);
  const [expError, setExpError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchMyExperiences()
      .then((data) => {
        if (active) {
          setExperiences(data);
          setExpError(null);
          setLoadedUserId(user.id);
        }
      })
      .catch((err) => {
        if (active) {
          setExpError(
            err instanceof Error ? err.message : "Failed to load your submissions."
          );
          setLoadedUserId(user.id);
        }
      });
    return () => {
      active = false;
    };
  }, [user]);

  const loadingExp = Boolean(user && loadedUserId !== user.id);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="neu-card h-44 animate-pulse p-6" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="neu-card-elevated p-8 text-center">
          <UserIcon
            className="mx-auto mb-3 h-10 w-10 text-[var(--accent)]"
            aria-hidden="true"
          />
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Sign in to view your profile
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Authenticate with your Google account to view your profile details and
            track your published alumni experiences.
          </p>
          <a
            href={getGoogleSignInUrl()}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            Sign in with Google
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <section className="neu-card-elevated p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {user.profileImage ? (
              <img
                src={user.profileImage}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="h-16 w-16 rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-xl font-bold text-[var(--accent)]">
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}

            <div>
              <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
                {user.name}
              </h1>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--text-secondary)]">
                <Mail className="h-4 w-4" aria-hidden="true" />
                {user.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              Role: {user.role}
            </span>
            {user.role === "ADMIN" && (
              <Link
                href="/admin"
                className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                Open Admin Dashboard
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="neu-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div><h2 className="text-lg font-bold">My placements</h2><p className="text-sm text-[var(--text-secondary)]">Manage your private academic profile, saved companies and eligibility recommendations.</p></div>
        <Link href="/student" className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white">Open placement dashboard</Link>
      </section>

      <section aria-labelledby="my-experiences-heading" className="space-y-4">
        <h2
          id="my-experiences-heading"
          className="text-xl font-bold text-[var(--text-primary)]"
        >
          My Submitted Alumni Experiences
        </h2>

        {loadingExp ? (
          <div className="neu-card h-36 animate-pulse p-6" />
        ) : expError ? (
          <ErrorState message={expError} />
        ) : experiences.length === 0 ? (
          <EmptyState
            title="No experiences submitted yet"
            description="Visit any company page to share your campus recruitment experience with students."
            action={
              <Link
                href="/companies"
                className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                Explore Companies
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {experiences.map((exp) => (
              <article key={exp.id} className="neu-card p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Link
                      href={`/companies/${exp.companyId}`}
                      className="text-base font-bold text-[var(--accent)] hover:underline"
                    >
                      {exp.companyName}
                    </Link>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {exp.jobRole} • Placement {exp.placementYear} •{" "}
                      {exp.interviewDifficulty}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {exp.verified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Published
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/12 px-2 py-0.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                      <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                      {exp.rating}/5
                    </span>
                  </div>
                </div>
                <p className="text-sm text-[var(--text-secondary)]">
                  {exp.overallExperience}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
