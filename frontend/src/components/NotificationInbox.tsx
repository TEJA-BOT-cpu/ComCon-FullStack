"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CalendarDays, Check, CheckCheck, RefreshCw } from "lucide-react";
import { dateLabel, timestampLabel } from "@/lib/driveDates";
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from "@/services/driveScheduleApi";
import type { DriveNotifications, DriveNotification } from "@/types/driveSchedule";

const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm font-semibold disabled:opacity-40";
const labels = { SCHEDULED:"Schedule published",RESCHEDULED:"Date changed",CANCELLED:"No longer upcoming" };
const colors = { SCHEDULED:"text-emerald-600 dark:text-emerald-400",RESCHEDULED:"text-amber-600 dark:text-amber-400",CANCELLED:"text-rose-600 dark:text-rose-400" };

function NotificationCard({ item, onRead, busy }: { item: DriveNotification; onRead: (id: number) => void; busy: boolean }) {
  const link = item.eventType !== "CANCELLED" && item.driveId !== null
    ? `/companies/${item.companyId}?tab=placements#drive-${item.driveId}` : `/companies/${item.companyId}`;
  return <article className={`neu-card flex flex-wrap items-start gap-4 p-4 sm:p-5 ${item.read ? "" : "border-[var(--accent)]/45"}`}>
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><CalendarDays size={21}/></div>
    <div className="min-w-0 flex-1 space-y-2">
      <div className="flex flex-wrap items-center gap-2"><span className={"text-xs font-bold " + colors[item.eventType]}>{labels[item.eventType]}</span>{!item.read && <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]">Unread</span>}</div>
      <h3 className="break-words text-lg font-bold">{item.driveTitle}</h3>
      <p className="text-sm font-semibold">{item.companyName} · Placement {item.placementYear}</p>
      <p className="text-sm text-[var(--text-secondary)]">
        {item.eventType === "CANCELLED" ? `The schedule for ${dateLabel(item.driveDate)} is no longer upcoming.`
          : item.eventType === "RESCHEDULED" && item.previousDriveDate ? `${dateLabel(item.previousDriveDate)} → ${dateLabel(item.driveDate)}`
          : `Published date: ${dateLabel(item.driveDate)}`}
      </p>
      <p className="text-xs text-[var(--text-muted)]">Update recorded {timestampLabel(item.createdAt)} IST</p>
      <Link className="inline-block text-sm font-semibold text-[var(--accent)]" href={link}>{item.eventType === "CANCELLED" || item.driveId===null ? "View company" : "Check current placement details"}</Link>
    </div>
    {!item.read && <button className={button} type="button" disabled={busy} onClick={() => onRead(item.id)}><Check size={16}/> Mark read</button>}
  </article>;
}

export function NotificationInbox() {
  const [unreadOnly,setUnreadOnly]=useState(false);
  const [page,setPage]=useState(0), [refresh,setRefresh]=useState(0);
  const [busy,setBusy]=useState(false), [actionError,setActionError]=useState("");
  const [result,setResult]=useState<{ key: string; data?: DriveNotifications; error?: string } | null>(null);
  const key=[unreadOnly,page,refresh].join(":");
  useEffect(() => {
    let active=true;
    fetchNotifications(unreadOnly,page).then(data => { if(active) setResult({key,data}); })
      .catch(err => { if(active) setResult({key,error:err instanceof Error ? err.message : "Could not load notifications."}); });
    return () => { active=false; };
  },[unreadOnly,page,key]);
  const current=result?.key===key?result:null;
  const data=current?.data;
  async function read(id?: number) {
    setBusy(true); setActionError("");
    try {
      if(id===undefined) await markAllNotificationsRead(); else await markNotificationRead(id);
      setPage(0); setRefresh(r=>r+1);
    } catch(err) { setActionError(err instanceof Error ? err.message : "Unable to mark notifications read."); }
    finally { setBusy(false); }
  }
  return <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
    <header className="space-y-2"><h1 className="flex items-center gap-3 text-3xl font-extrabold"><Bell size={28} className="text-[var(--accent)]"/> Notifications</h1><p className="text-sm text-[var(--text-secondary)]">Schedule updates for your saved companies. These are in-app alerts; check the current placement details before attending any drive.</p></header>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={!unreadOnly} className={button + (!unreadOnly?" border-[var(--accent)] text-[var(--accent)]":"")} onClick={()=>{setUnreadOnly(false);setPage(0);}}>All</button>
        <button type="button" aria-pressed={unreadOnly} className={button + (unreadOnly?" border-[var(--accent)] text-[var(--accent)]":"")} onClick={()=>{setUnreadOnly(true);setPage(0);}}>Unread{data ? ` (${data.unreadCount})` : ""}</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={button} disabled={busy} type="button" onClick={()=>setRefresh(r=>r+1)}><RefreshCw size={16}/> Refresh</button>
        <button className={button} disabled={busy || !data || data.unreadCount===0} type="button" onClick={()=>void read()}><CheckCheck size={16}/> Mark all read</button>
      </div>
    </div>
    {actionError && <p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-sm text-rose-500">{actionError}</p>}
    {!current ? <p role="status" className="neu-card p-5">Loading notifications…</p> : current.error ? <div role="alert" className="neu-card p-5">{current.error}</div> : data && <>
      {!data.items.length ? <div className="neu-card space-y-3 p-6"><h2 className="text-xl font-bold">{unreadOnly ? "No unread notifications" : "No schedule updates yet"}</h2><p className="text-sm text-[var(--text-secondary)]">Save companies on their details pages to follow published drives and date changes.</p><Link href="/companies" className={button}>Browse companies</Link><Link href="/drives" className={button+" ml-2"}>Upcoming drives</Link></div>
        : <div className="space-y-3">{data.items.map(item=><NotificationCard key={item.id} item={item} onRead={id=>void read(id)} busy={busy}/>)}</div>}
      {data.totalPages>1 && <div className="flex items-center justify-between"><button className={button} type="button" disabled={page===0} onClick={()=>setPage(p=>p-1)}>Previous</button><span className="text-sm">Page {page+1} of {data.totalPages}</span><button className={button} type="button" disabled={page+1>=data.totalPages} onClick={()=>setPage(p=>p+1)}>Next</button></div>}
    </>}
  </div>;
}
