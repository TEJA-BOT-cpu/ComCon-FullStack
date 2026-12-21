"use client";

import React, { useState } from "react";
import { Loader2, Send } from "lucide-react";
import {
  CreateAlumniExperiencePayload,
  InterviewDifficulty,
} from "@/types/alumni";

interface AlumniExperienceFormProps {
  companyName: string;
  authorName: string;
  onSubmit: (payload: CreateAlumniExperiencePayload) => Promise<void>;
}

export function AlumniExperienceForm({
  companyName,
  authorName,
  onSubmit,
}: AlumniExperienceFormProps) {
  const currentYear = new Date().getFullYear();

  const [form, setForm] = useState<CreateAlumniExperiencePayload>({
    graduationYear: currentYear,
    department: "",
    jobRole: "",
    placementYear: currentYear,
    interviewDifficulty: "MEDIUM",
    recruitmentProcess: "",
    interviewQuestions: "",
    preparationStrategy: "",
    overallExperience: "",
    adviceForStudents: "",
    rating: 4,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      !form.department.trim() ||
      !form.jobRole.trim() ||
      !form.recruitmentProcess.trim() ||
      !form.overallExperience.trim()
    ) {
      setError("Please complete all required fields before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(form);
      setForm({
        graduationYear: currentYear,
        department: "",
        jobRole: "",
        placementYear: currentYear,
        interviewDifficulty: "MEDIUM",
        recruitmentProcess: "",
        interviewQuestions: "",
        preparationStrategy: "",
        overallExperience: "",
        adviceForStudents: "",
        rating: 4,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit experience.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5" noValidate>
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-xs text-[var(--text-secondary)]">
        Submitting as <strong className="text-[var(--text-primary)]">{authorName}</strong>{" "}
        for <strong className="text-[var(--text-primary)]">{companyName}</strong>.
        Published submissions are automatically marked as published by the ComCon backend.
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-600 dark:text-rose-400"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="exp-role" className="mb-1.5 block text-sm font-semibold">
            Job Role <span className="text-rose-500">*</span>
          </label>
          <input
            id="exp-role"
            type="text"
            required
            value={form.jobRole}
            onChange={(e) => setForm((p) => ({ ...p, jobRole: e.target.value }))}
            placeholder="e.g., Software Engineer"
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label htmlFor="exp-dept" className="mb-1.5 block text-sm font-semibold">
            Department / Branch <span className="text-rose-500">*</span>
          </label>
          <input
            id="exp-dept"
            type="text"
            required
            value={form.department}
            onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
            placeholder="e.g., Computer Science"
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label htmlFor="exp-difficulty" className="mb-1.5 block text-sm font-semibold">
            Interview Difficulty <span className="text-rose-500">*</span>
          </label>
          <select
            id="exp-difficulty"
            value={form.interviewDifficulty}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                interviewDifficulty: e.target.value as InterviewDifficulty,
              }))
            }
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          >
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>
        </div>

        <div>
          <label htmlFor="exp-grad-year" className="mb-1.5 block text-sm font-semibold">
            Graduation Year <span className="text-rose-500">*</span>
          </label>
          <input
            id="exp-grad-year"
            type="number"
            min={1990}
            max={2100}
            required
            value={form.graduationYear}
            onChange={(e) =>
              setForm((p) => ({ ...p, graduationYear: Number(e.target.value) || currentYear }))
            }
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label htmlFor="exp-place-year" className="mb-1.5 block text-sm font-semibold">
            Placement Year <span className="text-rose-500">*</span>
          </label>
          <input
            id="exp-place-year"
            type="number"
            min={1990}
            max={2100}
            required
            value={form.placementYear}
            onChange={(e) =>
              setForm((p) => ({ ...p, placementYear: Number(e.target.value) || currentYear }))
            }
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label htmlFor="exp-rating" className="mb-1.5 block text-sm font-semibold">
            Experience Rating (1-5) <span className="text-rose-500">*</span>
          </label>
          <select
            id="exp-rating"
            value={form.rating}
            onChange={(e) => setForm((p) => ({ ...p, rating: Number(e.target.value) }))}
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          >
            <option value={5}>5 - Excellent</option>
            <option value={4}>4 - Good</option>
            <option value={3}>3 - Fair</option>
            <option value={2}>2 - Challenging</option>
            <option value={1}>1 - Poor</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="exp-process" className="mb-1.5 block text-sm font-semibold">
          Recruitment Process <span className="text-rose-500">*</span>
        </label>
        <textarea
          id="exp-process"
          rows={3}
          required
          value={form.recruitmentProcess}
          onChange={(e) => setForm((p) => ({ ...p, recruitmentProcess: e.target.value }))}
          placeholder="Describe each stage you went through (e.g., online assessment, technical rounds, HR round)."
          className="neu-input w-full px-3.5 py-2.5 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="exp-questions" className="mb-1.5 block text-sm font-semibold">
            Interview Questions Asked
          </label>
          <textarea
            id="exp-questions"
            rows={3}
            value={form.interviewQuestions}
            onChange={(e) => setForm((p) => ({ ...p, interviewQuestions: e.target.value }))}
            placeholder="Topics or representative questions asked during the interview."
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label htmlFor="exp-strategy" className="mb-1.5 block text-sm font-semibold">
            Preparation Strategy
          </label>
          <textarea
            id="exp-strategy"
            rows={3}
            value={form.preparationStrategy}
            onChange={(e) => setForm((p) => ({ ...p, preparationStrategy: e.target.value }))}
            placeholder="Resources, core concepts, and practice routines that helped you."
            className="neu-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>
      </div>

      <div>
        <label htmlFor="exp-overall" className="mb-1.5 block text-sm font-semibold">
          Overall Experience <span className="text-rose-500">*</span>
        </label>
        <textarea
          id="exp-overall"
          rows={3}
          required
          value={form.overallExperience}
          onChange={(e) => setForm((p) => ({ ...p, overallExperience: e.target.value }))}
          placeholder="Share your overall impression of the interview panel, communication, and process."
          className="neu-input w-full px-3.5 py-2.5 text-sm"
        />
      </div>

      <div>
        <label htmlFor="exp-advice" className="mb-1.5 block text-sm font-semibold">
          Advice for Students
        </label>
        <textarea
          id="exp-advice"
          rows={2}
          value={form.adviceForStudents}
          onChange={(e) => setForm((p) => ({ ...p, adviceForStudents: e.target.value }))}
          placeholder="Actionable tips for students preparing for upcoming drives."
          className="neu-input w-full px-3.5 py-2.5 text-sm"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-4 w-4" aria-hidden="true" />
          )}
          {submitting ? "Submitting..." : "Submit Experience"}
        </button>
      </div>
    </form>
  );
}
