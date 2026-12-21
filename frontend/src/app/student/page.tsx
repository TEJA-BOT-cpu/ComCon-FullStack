"use client";

import { useAuth } from "@/hooks/useAuth";
import { getGoogleSignInUrl } from "@/lib/env";
import { StudentDashboard } from "@/components/StudentDashboard";

export default function StudentPage() {
  const { user, loading } = useAuth();
  if (loading) return <div role="status" className="mx-auto max-w-5xl px-4 py-12">Checking your session…</div>;
  if (!user) return <div className="mx-auto max-w-xl px-4 py-16">
    <section className="neu-card-elevated space-y-4 p-8 text-center">
      <h1 className="text-2xl font-bold">Sign in to view your placement dashboard</h1>
      <p className="text-sm text-[var(--text-secondary)]">Your academic profile, saved companies and recommendations belong to your account.</p>
      <a href={getGoogleSignInUrl()} className="inline-flex rounded-xl bg-[var(--accent)] px-5 py-3 font-semibold text-white">Sign in with Google</a>
    </section>
  </div>;
  return <StudentDashboard key={user.id} name={user.name}/>;
}
