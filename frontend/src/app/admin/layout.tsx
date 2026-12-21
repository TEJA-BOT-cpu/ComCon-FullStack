"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MessageSquareText,
  PlusCircle,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { AdminLoadingSkeleton } from "@/components/Loading";
import { useToast } from "@/components/ToastProvider";
import { useAuth } from "@/hooks/useAuth";
import { fetchCurrentUser } from "@/services/authApi";
import { AuthUser } from "@/types/user";

type GuardState = "checking" | "authorized" | "unauthorized";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { logout } = useAuth();
  const { showToast } = useToast();

  const [guardState, setGuardState] = useState<GuardState>("checking");
  const [adminUser, setAdminUser] = useState<AuthUser | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const routerRef = useRef(router);
  const showToastRef = useRef(showToast);
  useEffect(() => {
    routerRef.current = router;
    showToastRef.current = showToast;
  }, [router, showToast]);

  useEffect(() => {
    let active = true;

    fetchCurrentUser()
      .then((currentUser) => {
        if (!active) return;

        if (!currentUser || currentUser.role !== "ADMIN") {
          setAdminUser(null);
          setGuardState("unauthorized");
          showToastRef.current(
            "error",
            currentUser
              ? "Administrator access is required to view that page."
              : "Please sign in with an administrator account."
          );
          routerRef.current.replace("/");
          return;
        }

        setAdminUser(currentUser);
        setGuardState("authorized");
      })
      .catch(() => {
        if (!active) return;
        setAdminUser(null);
        setGuardState("unauthorized");
        showToastRef.current(
          "error",
          "Could not verify administrator session. Redirecting to Home."
        );
        routerRef.current.replace("/");
      });

    return () => {
      active = false;
    };
  }, [pathname]);

  if (guardState === "checking") {
    return <AdminLoadingSkeleton />;
  }

  if (guardState !== "authorized" || !adminUser) {
    return null;
  }

  const navItems = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/companies", label: "Companies", icon: Building2, exact: false },
    {
      href: "/admin/companies/create",
      label: "Add Company",
      icon: PlusCircle,
      exact: true,
    },
    {
      href: "/admin/companies",
      label: "Manage Companies",
      icon: ListChecks,
      exact: true,
    },
    {
      href: "/admin/alumni-experiences",
      label: "Alumni Experiences",
      icon: MessageSquareText,
      exact: false,
    },
    { href: "/admin/users", label: "Users", icon: Users, exact: false },
  ];

  const handleLogout = async () => {
    await logout();
    router.replace("/");
  };

  const renderSidebarLinks = () => (
    <div className="flex flex-col gap-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
              active
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}

      <div className="my-2 border-t border-[var(--border-subtle)]" />

      <Link
        href="/"
        className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        Back to Home
      </Link>

      <button
        type="button"
        onClick={() => void handleLogout()}
        className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-400"
      >
        <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
        Logout
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Mobile Admin Header Bar */}
      <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          Admin Console
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle admin sidebar"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold"
        >
          {mobileMenuOpen ? (
            <X className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Menu className="h-4 w-4" aria-hidden="true" />
          )}
          Menu
        </button>
      </div>

      {mobileMenuOpen && (
        <aside
          aria-label="Admin mobile navigation"
          className="neu-card mb-6 p-4 lg:hidden"
        >
          {renderSidebarLinks()}
        </aside>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[250px_1fr]">
        {/* Desktop Sidebar */}
        <aside aria-label="Admin sidebar" className="hidden lg:block">
          <div className="neu-card sticky top-24 p-4 space-y-4">
            <div className="border-b border-[var(--border-subtle)] px-2 pb-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Admin Console
              </div>
              <p className="mt-1 truncate text-sm font-bold text-[var(--text-primary)]">
                {adminUser.name}
              </p>
              <p className="truncate text-xs text-[var(--text-secondary)]">
                {adminUser.email}
              </p>
            </div>
            {renderSidebarLinks()}
          </div>
        </aside>

        {/* Main Admin Workspace */}
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
