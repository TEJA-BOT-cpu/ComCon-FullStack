import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Code2,
  Compass,
  FileCheck2,
  Users,
} from "lucide-react";
import { HomeExplorer } from "@/components/HomeExplorer";
import {
  fetchCompaniesServer,
  fetchIndustriesServer,
} from "@/services/companyApi";

export const dynamic = "force-dynamic";

const PREP_PILLARS = [
  {
    icon: Code2,
    title: "Technical Foundations",
    description:
      "Review data structures, algorithms, relational database modeling, operating systems, and object-oriented design tailored to each company's stated skill expectations.",
  },
  {
    icon: FileCheck2,
    title: "Recruitment Stage Readiness",
    description:
      "Understand online assessment patterns, coding rounds, technical deep-dives, and behavioral interviews before campus drives begin.",
  },
  {
    icon: Users,
    title: "Alumni Insights",
    description:
      "Read firsthand placement accounts shared by graduates, including interview topics, preparation strategies, and practical advice.",
  },
  {
    icon: Briefcase,
    title: "Eligibility & Role Clarity",
    description:
      "Verify branch eligibility criteria, job role expectations, and official organization links directly from centralized placement records.",
  },
];

export default async function HomePage() {
  const [companiesRes, industriesRes] = await Promise.all([
    fetchCompaniesServer(),
    fetchIndustriesServer(),
  ]);

  return (
    <div className="pb-16">
      {/* Hero Section */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-3xl space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Campus Placement &amp; Career Hub
            </span>

            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-5xl">
              Discover Companies
            </h1>

            <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              Explore campus recruiting organizations, review verified placement eligibility
              and recruitment workflows, and learn directly from alumni interview
              experiences so you can prepare with clarity and confidence.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/companies"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)]"
              >
                Browse All Companies
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/companies?view=placements" className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:opacity-90">
                <Briefcase className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                Find Placement Roles
              </Link>
              <a
                href="#placement-prep"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:opacity-90"
              >
                <BookOpen className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                Placement Preparation Guide
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Live Company Directory */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <HomeExplorer
          initialCompanies={companiesRes.data}
          initialIndustries={industriesRes.data}
          initialError={companiesRes.error}
          showFeaturedSplit={true}
        />
      </section>

      {/* Placement Preparation Information */}
      <section
        id="placement-prep"
        aria-labelledby="placement-prep-heading"
        className="mx-auto mt-16 max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="neu-card-elevated p-6 sm:p-10">
          <div className="max-w-2xl">
            <h2
              id="placement-prep-heading"
              className="text-2xl font-bold tracking-tight text-[var(--text-primary)]"
            >
              Placement Preparation Information
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Build a structured campus placement plan by aligning your technical
              preparation with each recruiter&apos;s process and alumni feedback.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PREP_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5"
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {pillar.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
