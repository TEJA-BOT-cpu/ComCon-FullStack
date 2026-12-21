import React from "react";
import Link from "next/link";
import { Building2 } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-[var(--text-primary)]">ComCon</p>
            <p className="text-xs text-[var(--text-secondary)]">
              College Placement &amp; Career Exploration Platform
            </p>
          </div>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap gap-5 text-sm text-[var(--text-secondary)]">
          <Link href="/" className="hover:text-[var(--text-primary)]">
            Home
          </Link>
          <Link href="/companies" className="hover:text-[var(--text-primary)]">
            Companies
          </Link>
          <Link href="/#placement-prep" className="hover:text-[var(--text-primary)]">
            Placement Preparation
          </Link>
          <Link href="/profile" className="hover:text-[var(--text-primary)]">
            My Profile
          </Link>
        </nav>
      </div>
    </footer>
  );
}
