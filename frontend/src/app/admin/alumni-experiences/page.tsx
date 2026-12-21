"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Star, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState, ErrorState } from "@/components/ErrorState";
import { useToast } from "@/components/ToastProvider";
import {
  deleteAdminExperience,
  fetchAdminExperiences,
} from "@/services/adminApi";
import { AlumniExperience } from "@/types/alumni";

export default function AdminAlumniExperiencesPage() {
  const { showToast } = useToast();

  const [experiences, setExperiences] = useState<AlumniExperience[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState<AlumniExperience | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminExperiences();
      setExperiences(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load alumni experiences."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminExperiences()
      .then((data) => {
        if (active) {
          setExperiences(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load alumni experiences."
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

  const handleDelete = async () => {
    if (!target) return;
    setDeleting(true);
    try {
      await deleteAdminExperience(target.id);
      setExperiences((prev) => prev.filter((item) => item.id !== target.id));
      showToast("success", "Alumni experience removed.");
      setTarget(null);
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to remove experience."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
          Alumni Experiences Moderation
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Review and remove inappropriate or off-topic student/alumni submissions.
        </p>
      </div>

      {loading ? (
        <div className="neu-card h-64 animate-pulse p-6" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : experiences.length === 0 ? (
        <EmptyState
          title="No alumni experiences submitted"
          description="Submitted interview experiences will appear here for moderation."
        />
      ) : (
        <div className="space-y-4">
          {experiences.map((exp) => (
            <article key={exp.id} className="neu-card p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/companies/${exp.companyId}`}
                      className="text-base font-bold text-[var(--accent)] hover:underline"
                    >
                      {exp.companyName}
                    </Link>
                    <span className="text-xs text-[var(--text-muted)]">•</span>
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {exp.jobRole}
                    </span>
                    {exp.verified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Published
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Submitted by {exp.authorName} ({exp.department}, Class of{" "}
                    {exp.graduationYear}) •{" "}
                    {new Date(exp.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/12 px-2.5 py-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    {exp.rating}/5
                  </span>
                  <button
                    type="button"
                    onClick={() => setTarget(exp)}
                    aria-label={`Remove experience by ${exp.authorName}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>

              <p className="text-sm text-[var(--text-secondary)]">
                {exp.overallExperience}
              </p>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        title="Remove Alumni Experience"
        description={
          target
            ? `Permanently delete the experience submitted by ${target.authorName} for ${target.companyName}?`
            : ""
        }
        confirmLabel="Remove Experience"
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setTarget(null)}
      />
    </div>
  );
}
