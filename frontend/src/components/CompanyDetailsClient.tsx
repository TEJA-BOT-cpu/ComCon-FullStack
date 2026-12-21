"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  MapPin,
  Sparkles,
  Star,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getGoogleSignInUrl } from "@/lib/env";
import {
  fetchCompanyExperiences,
  submitAlumniExperience,
} from "@/services/alumniApi";
import {
  AlumniExperience,
  CreateAlumniExperiencePayload,
} from "@/types/alumni";
import { Company } from "@/types/company";
import { resolveCompanyLogo } from "@/lib/companyLogo";
import { PlacementDrive, PlacementProfile } from "@/types/placement";
import { PlacementDetails } from "./PlacementDetails";
import { CompanyBookmarkButton } from "./CompanyBookmarkButton";
import { AlumniExperienceForm } from "./AlumniExperienceForm";
import { EmptyState } from "./ErrorState";
import { useToast } from "./ToastProvider";

interface CompanyDetailsClientProps {
  company: Company;
  initialTab?: DetailTab;
  initialExperiences: AlumniExperience[];
  placementProfile?: PlacementProfile | null;
  placementDrives?: PlacementDrive[];
  placementError?: string | null;
}

type DetailTab = "overview" | "placements" | "recruitment" | "preparation" | "alumni";

export function CompanyDetailsClient({
  company,
  initialTab = "overview",
  initialExperiences,
  placementProfile,
  placementDrives = [],
  placementError,
}: CompanyDetailsClientProps) {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<DetailTab>(initialTab);
  const [experiences, setExperiences] =
    useState<AlumniExperience[]>(initialExperiences);

  const handleSubmitExperience = async (
    payload: CreateAlumniExperiencePayload
  ) => {
    const created = await submitAlumniExperience(company.id, payload);
    setExperiences((prev) => [created, ...prev]);
    showToast("success", "Your alumni experience has been published.");
    // Refresh list in background for complete consistency
    fetchCompanyExperiences(company.id)
      .then(setExperiences)
      .catch(() => undefined);
  };

  const renderUnavailable = (label: string) => (
    <p className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-sm italic text-[var(--text-muted)]">
      {label} has not been provided by the placement office yet.
    </p>
  );

  const tabs: { id: DetailTab; label: string }[] = [
    { id: "overview", label: "Overview & Roles" },
    { id: "placements", label: "Placement Drives" },
    { id: "recruitment", label: "Recruitment & Eligibility" },
    { id: "preparation", label: "Skills & Preparation" },
    { id: "alumni", label: `Alumni Experiences (${experiences.length})` },
  ];

  const initials = company.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link
          href="/companies"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Companies
        </Link>
      </div>

      {/* Header Card */}
      <section className="neu-card-elevated p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            {resolveCompanyLogo(company) ? (
              <img
                src={resolveCompanyLogo(company) || undefined}
                alt={`${company.name} logo`}
                className="h-16 w-16 shrink-0 rounded-2xl border border-[var(--border-subtle)] bg-white object-contain p-2"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-lg font-extrabold text-[var(--accent)]"
              >
                {initials || <Building2 className="h-7 w-7" />}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  {company.name}
                </h1>
                {company.featured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Featured
                  </span>
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)]">
                  <Briefcase className="h-4 w-4" aria-hidden="true" />
                  {company.industry}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  {company.headquarters}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-start gap-2">
          {!authLoading && user && <CompanyBookmarkButton key={`${user.id}-${company.id}`} companyId={company.id}/>}
          {company.website && (
            <a
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)]/40"
            >
              Official Website
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
          </div>
        </div>

        {/* Tab Bar */}
        <div
          role="tablist"
          aria-label="Company details sections"
          className="mt-8 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-5"
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  selected
                    ? "bg-[var(--accent)] text-white shadow-sm"
                    : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Tab Content */}
      <div className="mt-6 space-y-6">
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <section className="neu-card p-6 lg:col-span-2 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  Company Overview
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                  {company.description}
                </p>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-5">
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Job Opportunities &amp; Roles
                </h3>
                <div className="mt-2">
                  {company.jobRoles ? (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                      {company.jobRoles}
                    </p>
                  ) : (
                    renderUnavailable("Job role information")
                  )}
                </div>
              </div>
            </section>

            <aside className="neu-card p-6 space-y-5">
              {placementProfile && (placementProfile.foundedYear !== null || placementProfile.companySize || placementProfile.careersUrl) && (
                <div className="space-y-3 border-b border-[var(--border-subtle)] pb-4">
                  <h2 className="text-base font-bold">Company profile</h2>
                  {placementProfile.foundedYear !== null && <p className="text-sm text-[var(--text-secondary)]">Founded: {placementProfile.foundedYear}</p>}
                  {placementProfile.companySize && <p className="text-sm text-[var(--text-secondary)]">Company size: {placementProfile.companySize}</p>}
                  {placementProfile.careersUrl && /^https?:\/\//i.test(placementProfile.careersUrl) && <a className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)]" href={placementProfile.careersUrl} target="_blank" rel="noopener noreferrer">Careers page <ExternalLink size={15}/></a>}
                </div>
              )}
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                  <Wallet className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  Compensation / Package
                </h2>
                <div className="mt-2.5">
                  {company.salaryInfo ? (
                    <p className="rounded-xl bg-[var(--accent-soft)] px-3.5 py-2.5 text-sm font-semibold text-[var(--accent)]">
                      {company.salaryInfo}
                    </p>
                  ) : (
                    renderUnavailable("Salary or package information")
                  )}
                </div>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)] space-y-1.5">
                <p className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Updated{" "}
                  {new Date(company.updatedAt).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </p>
              </div>
            </aside>
          </div>
        )}

        {activeTab === "placements" && (
          <section aria-label="Placement drives" className="space-y-4">
            <h2 className="text-xl font-bold">Placement drives by year</h2>
            {placementError ? <p role="alert" className="neu-card p-4 text-sm text-[var(--text-secondary)]">Unable to load placement drives. Refresh the page to try again.</p> : <PlacementDetails drives={[...placementDrives].sort((a, b) => b.placementYear - a.placementYear)}/>}
          </section>
        )}

        {activeTab === "recruitment" && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className="neu-card p-6 space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <CheckCircle2 className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
                Recruitment Stages
              </h2>
              {company.recruitmentProcess ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                  {company.recruitmentProcess}
                </p>
              ) : (
                renderUnavailable("Recruitment process details")
              )}
            </section>

            <section className="neu-card p-6 space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <GraduationCap className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
                Eligibility Requirements
              </h2>
              {company.eligibilityCriteria ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                  {company.eligibilityCriteria}
                </p>
              ) : (
                renderUnavailable("Eligibility criteria")
              )}
            </section>
          </div>
        )}

        {activeTab === "preparation" && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className="neu-card p-6 space-y-3">
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Technical Skills Required
              </h2>
              {company.requiredSkills ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {company.requiredSkills
                    .split(/[,;\n]+/)
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)]"
                      >
                        {skill}
                      </span>
                    ))}
                </div>
              ) : (
                renderUnavailable("Required technical skills")
              )}
            </section>

            <section className="neu-card p-6 space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <BookOpen className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
                Interview Preparation Information
              </h2>
              {company.preparationInfo ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                  {company.preparationInfo}
                </p>
              ) : (
                renderUnavailable("Interview preparation guidance")
              )}
            </section>
          </div>
        )}

        {activeTab === "alumni" && (
          <div className="space-y-6">
            {/* Submission Card */}
            <section className="neu-card p-6">
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Share Your Alumni Experience
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Help fellow students understand the interview stages and preparation
                focus for {company.name}.
              </p>

              <div className="mt-5">
                {authLoading ? (
                  <div className="h-24 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
                ) : user ? (
                  <AlumniExperienceForm
                    companyName={company.name}
                    authorName={user.name}
                    onSubmit={handleSubmitExperience}
                  />
                ) : (
                  <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        Sign in with Google to submit an alumni experience
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        Submissions are linked to your verified account.
                      </p>
                    </div>
                    <a
                      href={getGoogleSignInUrl()}
                      className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
                    >
                      Sign in with Google
                    </a>
                  </div>
                )}
              </div>
            </section>

            {/* Existing Experiences */}
            {experiences.length === 0 ? (
              <EmptyState
                title="No alumni experiences yet"
                description={`Be the first student or graduate to share an interview experience for ${company.name}.`}
              />
            ) : (
              <div className="space-y-4">
                {experiences.map((exp) => (
                  <article key={exp.id} className="neu-card p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {exp.authorProfileImage ? (
                          <img
                            src={exp.authorProfileImage}
                            alt={exp.authorName}
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 rounded-full object-cover"
                          />
                        ) : (
                          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-soft)] text-sm font-bold text-[var(--accent)]">
                            {exp.authorName.charAt(0).toUpperCase()}
                          </span>
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-[var(--text-primary)]">
                              {exp.authorName}
                            </h3>
                            {exp.verified && (
                              <span
                                title="Automatically published upon authenticated submission"
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400"
                              >
                                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                Published
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[var(--text-secondary)]">
                            {exp.jobRole} • {exp.department} • Class of {exp.graduationYear} •
                            Placed {exp.placementYear}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <span className="rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-bold text-[var(--text-primary)]">
                          {exp.interviewDifficulty}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/12 px-2.5 py-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                          <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          {exp.rating}/5
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-sm">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          Recruitment Process
                        </h4>
                        <p className="mt-1 whitespace-pre-line text-[var(--text-secondary)]">
                          {exp.recruitmentProcess}
                        </p>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          Overall Experience
                        </h4>
                        <p className="mt-1 whitespace-pre-line text-[var(--text-secondary)]">
                          {exp.overallExperience}
                        </p>
                      </div>
                      {exp.interviewQuestions && (
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                            Interview Questions
                          </h4>
                          <p className="mt-1 whitespace-pre-line text-[var(--text-secondary)]">
                            {exp.interviewQuestions}
                          </p>
                        </div>
                      )}
                      {exp.preparationStrategy && (
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                            Preparation Strategy
                          </h4>
                          <p className="mt-1 whitespace-pre-line text-[var(--text-secondary)]">
                            {exp.preparationStrategy}
                          </p>
                        </div>
                      )}
                    </div>

                    {exp.adviceForStudents && (
                      <div className="rounded-xl bg-[var(--bg-subtle)] px-4 py-3 text-sm">
                        <span className="font-bold text-[var(--text-primary)]">
                          Advice for Students:{" "}
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          {exp.adviceForStudents}
                        </span>
                      </div>
                    )}

                    <p className="text-xs text-[var(--text-muted)]">
                      Submitted on{" "}
                      {new Date(exp.createdAt).toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
