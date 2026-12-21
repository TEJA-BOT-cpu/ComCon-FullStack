"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { fetchUnreadCount, NOTIFICATION_CHANGE_EVENT } from "@/services/driveScheduleApi";

export function NotificationBell() {
  const [unread, setUnread] = useState<number | null>(null);
  useEffect(() => {
    let active = true, sequence = 0;
    function refresh() {
      const current = ++sequence;
      fetchUnreadCount()
        .then(result => { if (active && current === sequence) setUnread(result.unreadCount); })
        .catch(() => { if (active && current === sequence) setUnread(null); });
    }
    refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus",refresh);
    window.addEventListener(NOTIFICATION_CHANGE_EVENT,refresh);
    return () => { active=false; window.clearInterval(timer); window.removeEventListener("focus",refresh); window.removeEventListener(NOTIFICATION_CHANGE_EVENT,refresh); };
  }, []);
  return <Link href="/notifications" aria-label={unread === null ? "Notifications" : `Notifications, ${unread} unread`} title="Notifications"
    className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
    <Bell size={18} aria-hidden="true"/>
    {unread !== null && unread > 0 && <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">{unread > 99 ? "99+" : unread}</span>}
  </Link>;
}
