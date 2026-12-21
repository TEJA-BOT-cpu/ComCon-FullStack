"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Shield, User as UserIcon } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState, ErrorState } from "@/components/ErrorState";
import { useToast } from "@/components/ToastProvider";
import { useAuth } from "@/hooks/useAuth";
import { fetchAdminUsers, updateAdminUserRole } from "@/services/adminApi";
import { AdminUser, UserRole } from "@/types/user";

export default function AdminUsersPage() {
  const { user: currentUser, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pendingChange, setPendingChange] = useState<{
    user: AdminUser;
    nextRole: UserRole;
  } | null>(null);
  const [updating, setUpdating] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminUsers();
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminUsers()
      .then((data) => {
        if (active) {
          setUsers(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load users.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const adminCount = users.filter((u) => u.role === "ADMIN").length;

  const confirmRoleUpdate = async () => {
    if (!pendingChange) return;
    setUpdating(true);
    try {
      const updated = await updateAdminUserRole(
        pendingChange.user.id,
        pendingChange.nextRole
      );
      setUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? updated : u))
      );
      showToast(
        "success",
        `Updated ${updated.name}'s role to ${updated.role}.`
      );
      setPendingChange(null);
      if (currentUser && updated.id === currentUser.id) {
        await refreshUser();
      }
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to update user role."
      );
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
          Manage Users
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          View registered Google accounts and manage ADMIN / USER role permissions.
        </p>
      </div>

      {loading ? (
        <div className="neu-card h-64 animate-pulse p-6" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadUsers()} />
      ) : users.length === 0 ? (
        <EmptyState
          title="No registered users"
          description="Users appear here after signing in with Google."
        />
      ) : (
        <div className="neu-card overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <caption className="visually-hidden">Registered ComCon users</caption>
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs uppercase tracking-wider text-[var(--text-muted)]">
              <tr>
                <th scope="col" className="px-5 py-3.5 font-bold">
                  ID
                </th>
                <th scope="col" className="px-5 py-3.5 font-bold">
                  User
                </th>
                <th scope="col" className="px-5 py-3.5 font-bold">
                  Email
                </th>
                <th scope="col" className="px-5 py-3.5 font-bold">
                  Role
                </th>
                <th scope="col" className="px-5 py-3.5 font-bold text-right">
                  Role Controls
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {users.map((u) => {
                const isLastAdmin = u.role === "ADMIN" && adminCount <= 1;
                const nextRole: UserRole = u.role === "ADMIN" ? "USER" : "ADMIN";
                return (
                  <tr key={u.id} className="hover:bg-[var(--bg-subtle)]/50">
                    <td className="px-5 py-4 font-mono text-xs text-[var(--text-muted)]">
                      #{u.id}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {u.profileImage ? (
                          <img
                            src={u.profileImage}
                            alt={u.name}
                            referrerPolicy="no-referrer"
                            className="h-9 w-9 rounded-full object-cover"
                          />
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent)]">
                            {u.name.charAt(0).toUpperCase()}
                          </span>
                        )}
                        <span className="font-bold text-[var(--text-primary)]">
                          {u.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-[var(--text-secondary)]">
                      {u.email}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold uppercase ${
                          u.role === "ADMIN"
                            ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {u.role === "ADMIN" ? (
                          <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        disabled={isLastAdmin}
                        title={
                          isLastAdmin
                            ? "Cannot demote the last remaining administrator"
                            : `Change role to ${nextRole}`
                        }
                        onClick={() => setPendingChange({ user: u, nextRole })}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          u.role === "ADMIN"
                            ? "border border-amber-500/40 text-amber-600 hover:bg-amber-500/10 dark:text-amber-400"
                            : "border border-[var(--accent)]/40 text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                        }`}
                      >
                        {u.role === "ADMIN" ? "Demote to USER" : "Promote to ADMIN"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingChange)}
        title="Confirm Role Change"
        description={
          pendingChange
            ? `Change ${pendingChange.user.name} (${pendingChange.user.email}) from ${pendingChange.user.role} to ${pendingChange.nextRole}? Role changes apply immediately on their next API request.`
            : ""
        }
        confirmLabel={
          pendingChange ? `Set Role to ${pendingChange.nextRole}` : "Confirm"
        }
        destructive={pendingChange?.nextRole === "USER"}
        busy={updating}
        onConfirm={() => void confirmRoleUpdate()}
        onCancel={() => setPendingChange(null)}
      />
    </div>
  );
}
