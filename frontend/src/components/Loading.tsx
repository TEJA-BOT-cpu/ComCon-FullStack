import React from "react";

export function CompanyCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="neu-card flex flex-col justify-between p-5 animate-pulse"
    >
      <div>
        <div className="mb-4 flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-xl bg-[var(--bg-subtle)]" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-2/3 rounded bg-[var(--bg-subtle)]" />
            <div className="h-3 w-1/2 rounded bg-[var(--bg-subtle)]" />
          </div>
        </div>
        <div className="space-y-2">
          <div className="h-3 w-full rounded bg-[var(--bg-subtle)]" />
          <div className="h-3 w-5/6 rounded bg-[var(--bg-subtle)]" />
          <div className="h-3 w-2/3 rounded bg-[var(--bg-subtle)]" />
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between pt-4 border-t border-[var(--border-subtle)]">
        <div className="h-3 w-24 rounded bg-[var(--bg-subtle)]" />
        <div className="h-8 w-28 rounded-lg bg-[var(--bg-subtle)]" />
      </div>
    </div>
  );
}

export function Loading({
  label = "Loading...",
  cards = 6,
}: {
  label?: string;
  cards?: number;
}) {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="visually-hidden">{label}</span>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, idx) => (
          <CompanyCardSkeleton key={idx} />
        ))}
      </div>
    </div>
  );
}

export function AdminLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-6xl px-4 py-10 sm:px-6"
    >
      <span className="visually-hidden">Verifying administrator access...</span>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">
        <div className="neu-card h-80 animate-pulse p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-9 rounded-lg bg-[var(--bg-subtle)]" />
          ))}
        </div>
        <div className="space-y-5">
          <div className="h-9 w-56 animate-pulse rounded-lg bg-[var(--bg-subtle)]" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="neu-card h-28 animate-pulse p-4" />
            ))}
          </div>
          <div className="neu-card h-64 animate-pulse p-5" />
        </div>
      </div>
    </div>
  );
}
