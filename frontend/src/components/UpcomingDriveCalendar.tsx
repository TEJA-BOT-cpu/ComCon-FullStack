"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { dateLabel, monthBounds, monthLabel, shiftMonth } from "@/lib/driveDates";
import { fetchUpcomingDrives } from "@/services/driveScheduleApi";
import type { UpcomingDrives } from "@/types/driveSchedule";

const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm font-semibold disabled:opacity-40";

export function UpcomingDriveCalendar({ initialToday }: { initialToday: string }) {
  const [month, setMonth] = useState(() => initialToday.slice(0,7));
  const [day, setDay] = useState("");
  const [page, setPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: UpcomingDrives; error?: string } | null>(null);
  const bounds = monthBounds(month), key = [month,day,page,refresh].join(":");
  useEffect(() => {
    let active = true;
    fetchUpcomingDrives(bounds.from,bounds.to,day,page)
      .then(data => { if (active) setResult({ key,data }); })
      .catch(err => { if (active) setResult({ key,error: err instanceof Error ? err.message : "Unable to load upcoming placement drives." }); });
    return () => { active = false; };
  }, [bounds.from,bounds.to,day,page,key]);
  const current = result?.key === key ? result : null;
  const data = current?.data;
  // Keep the month summary visible when paging or selecting one date.
  const monthData = result?.data?.from === bounds.from ? result.data : undefined;
  const today = monthData?.today ?? initialToday;
  const counts = new Map(monthData?.days.map(d => [d.date,d.count]) ?? []);
  const firstMonth = today.slice(0,7), lastMonth = "2100-12";
  function goMonth(next: string) {
    if (next < firstMonth || next > lastMonth || !/^\d{4}-\d{2}$/.test(next)) return;
    setMonth(next); setDay(""); setPage(0);
  }
  function selectDay(value: string) { setDay(old => old === value ? "" : value); setPage(0); }
  return <div className="mx-auto max-w-7xl space-y-7 px-4 py-10 sm:px-6 lg:px-8">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-2"><h1 className="flex flex-wrap items-center gap-3 text-3xl font-extrabold"><CalendarDays className="text-[var(--accent)]" size={30}/> Upcoming placement drives</h1>
        <p className="text-sm text-[var(--text-secondary)]">Published campus drive dates, in India Standard Time. Open a drive to review the job roles and eligibility.</p></div>
      <Link href="/notifications" className={button}>My notifications <ArrowRight size={16}/></Link>
    </header>
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <section aria-label="Drive calendar" className="neu-card space-y-5 p-3 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" aria-label="Previous month" className={button} disabled={month <= firstMonth} onClick={() => goMonth(shiftMonth(month,-1))}><ChevronLeft size={20}/></button>
          <h2 className="text-lg font-bold sm:text-xl">{monthLabel(month)}</h2>
          <button type="button" aria-label="Next month" className={button} disabled={month >= lastMonth} onClick={() => goMonth(shiftMonth(month,1))}><ChevronRight size={20}/></button>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <label className="space-y-1 text-xs font-semibold">Jump to month<input className="neu-input block px-2 py-1.5 text-sm" type="month" min={firstMonth} max={lastMonth} value={month} onChange={e => goMonth(e.target.value)}/></label>
          <button className={button} type="button" onClick={() => { goMonth(firstMonth); setDay(""); setPage(0); }}>This month</button>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(label => <span key={label} className="py-1 text-center text-xs font-semibold text-[var(--text-muted)]">{label}</span>)}
          {Array.from({length: bounds.firstWeekday},(_,i) => <div key={"pad-"+i}/>)}
          {Array.from({length:bounds.days},(_,i) => {
            const date = month + "-" + String(i+1).padStart(2,"0");
            const count = counts.get(date) ?? 0, past = date < today, selected = day === date;
            return <button key={date} type="button" aria-label={`${dateLabel(date)}, ${count} ${count === 1 ? "drive" : "drives"}`} aria-pressed={selected} disabled={past}
              onClick={() => selectDay(date)} className={`flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border p-1 text-sm sm:min-h-16 ${selected ? "border-[var(--accent)] bg-[var(--accent)] text-white" : count ? "border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)]" : "border-transparent bg-[var(--bg-subtle)]"} ${past ? "opacity-35" : ""} ${date === today && !selected ? "ring-1 ring-[var(--accent)]" : ""}`}>
              <span className="font-semibold">{i+1}</span>{count > 0 && <span className="text-[10px] font-semibold tabular-nums sm:text-xs">{count} <span className="hidden sm:inline">{count === 1 ? "drive" : "drives"}</span></span>}
            </button>;
          })}
        </div>
        {monthData && <p className="text-sm text-[var(--text-secondary)]">{monthData.days.reduce((sum,d) => sum+d.count,0)} scheduled drives this month. Select a future date to filter the agenda.</p>}
        <p className="text-xs text-[var(--text-muted)]">Past and undated drives are not shown. Times and venues are not assumed if they are not published.</p>
      </section>
      <section className="space-y-4" aria-labelledby="agenda-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 id="agenda-heading" className="text-xl font-bold">{day ? dateLabel(day) : monthLabel(month) + " agenda"}</h2>
            {data && <p className="text-sm text-[var(--text-secondary)]">{data.totalElements} upcoming {data.totalElements === 1 ? "drive" : "drives"}</p>}</div>
          <div className="flex flex-wrap gap-2">{day && <button className={button} type="button" onClick={() => { setDay(""); setPage(0); }}>All dates</button>}<button className={button} type="button" onClick={() => setRefresh(v => v+1)}><RefreshCw size={15}/> Refresh</button></div>
        </div>
        {!current ? <div role="status" className="neu-card p-6">Loading placement drives…</div> : current.error ? <div role="alert" className="neu-card space-y-3 p-5"><p>{current.error}</p><button className={button} type="button" onClick={() => setRefresh(v => v+1)}>Retry</button></div> : data && <>
          {!data.items.length ? <div className="neu-card space-y-2 p-6"><CalendarDays className="text-[var(--text-muted)]" size={26}/><h3 className="font-bold">No scheduled drives</h3><p className="text-sm text-[var(--text-secondary)]">There are no upcoming drives for this selection. Try another date or month.</p></div> : data.items.map(drive => <article key={drive.id} className="neu-card flex flex-wrap items-start gap-4 p-4 sm:p-5">
            <div className="min-w-0 flex-1 space-y-2"><p className="text-xs font-bold text-[var(--accent)]">{dateLabel(drive.driveDate)}{drive.driveDate === today && " · Today"}</p><h3 className="break-words text-lg font-bold">{drive.title}</h3>
              <Link href={`/companies/${drive.companyId}`} className="font-semibold hover:text-[var(--accent)]">{drive.companyName}</Link>
              <p className="text-xs text-[var(--text-secondary)]">{drive.industry} · {drive.headquarters} · Placement {drive.placementYear} · {drive.roleCount} {drive.roleCount === 1 ? "role" : "roles"}</p>
              <Link className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)]" href={`/companies/${drive.companyId}?tab=placements#drive-${drive.id}`}>View placement details <ArrowRight size={16}/></Link>
            </div>
          </article>)}
          {data.totalPages > 1 && <div className="flex items-center justify-between gap-2"><button type="button" className={button} disabled={page===0} onClick={() => setPage(p=>p-1)}>Previous</button><span className="text-sm">Page {page+1} of {data.totalPages}</span><button type="button" className={button} disabled={page+1>=data.totalPages} onClick={() => setPage(p=>p+1)}>Next</button></div>}
        </>}
      </section>
    </div>
  </div>;
}
