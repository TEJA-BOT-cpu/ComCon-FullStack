"use client";

import { useAuth } from "@/hooks/useAuth";
import { getGoogleSignInUrl } from "@/lib/env";
import { NotificationInbox } from "@/components/NotificationInbox";

export default function NotificationsPage() {
  const { user, loading } = useAuth();
  if (loading) return <div role="status" className="mx-auto max-w-4xl px-4 py-12">Checking your session…</div>;
  if (!user) return <div className="mx-auto max-w-xl px-4 py-16"><section className="neu-card space-y-4 p-8 text-center">
    <h1 className="text-2xl font-bold">Sign in to view notifications</h1><p className="text-sm text-[var(--text-secondary)]">Save companies to receive their placement schedule updates.</p>
    <a href={getGoogleSignInUrl()} className="inline-flex rounded-xl bg-[var(--accent)] px-5 py-3 font-semibold text-white">Sign in with Google</a>
  </section></div>;
  return <NotificationInbox key={user.id}/>;
}
