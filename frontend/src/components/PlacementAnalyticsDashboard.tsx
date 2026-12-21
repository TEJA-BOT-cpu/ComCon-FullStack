"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { BarChart3, BriefcaseBusiness, Building2, CalendarDays, CheckCircle2, ChevronRight, Code2, RefreshCw, Users, Wallet } from "lucide-react";
import { fetchPlacementAnalytics } from "@/services/placementAnalyticsApi";
import { PlacementAnalytics, PlacementAnalyticsSummary } from "@/types/placementAnalytics";

const integer = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const decimal = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const count = (value: number | null) => value === null ? "Not reported" : integer.format(value);
const ctc = (value: number | null) => value === null ? "Not disclosed" : money.format(value);
const card = "neu-card min-w-0 p-5 sm:p-6";
const muted = "text-sm text-[var(--text-secondary)]";
const heading = "text-lg font-bold tracking-tight text-[var(--text-primary)]";

function Bar({ value, max, color = "var(--accent)" }: { value: number | null; max: number; color?: string }) {
  const width = value === null || max <= 0 ? 0 : Math.min(100, Math.max(0, value / max * 100));
  return <div className="h-2.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]" aria-hidden="true">
    <div className="h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${width}%`, backgroundColor: color }}/>
  </div>;
}
function EmptyPanel({ children }: { children: string }) {
  return <p className="rounded-xl border border-dashed border-[var(--border-subtle)] p-5 text-sm text-[var(--text-secondary)]">{children}</p>;
}
function Coverage({ label, reported, total }: { label: string; reported: number; total: number }) {
  return <div className="space-y-1.5">
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
      <span className="text-[var(--text-secondary)]">{label}</span><span className="font-semibold tabular-nums">{count(reported)} of {count(total)} roles</span>
    </div>
    <Bar value={reported} max={total}/>
  </div>;
}

type Metric = "driveCount" | "roleCount" | "selectedCount" | "averageCtcInr";
const metrics: { value: Metric; label: string }[] = [
  { value: "driveCount", label: "Drives" },
  { value: "roleCount", label: "Roles" },
  { value: "selectedCount", label: "Selections" },
  { value: "averageCtcInr", label: "Average CTC" },
];
function YearlyTrend({ trends, year, onYearChange, loading, metric, onMetricChange }: { trends: PlacementAnalytics["yearlyTrends"]; year: number | null; onYearChange: (y: number) => void; loading: boolean; metric: Metric; onMetricChange: (metric: Metric) => void }) {
  const max = Math.max(0, ...trends.map(item => item.summary[metric] ?? 0));
  return <section className={card + " space-y-5"}>
    <div><h2 className={heading}>Year-wise trends</h2><p className={muted + " mt-1"}>Compare every published year. Select a year to filter the dashboard.</p></div>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Trend metric">
      {metrics.map(item => <button key={item.value} type="button" aria-pressed={metric === item.value} onClick={() => onMetricChange(item.value)}
        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${metric === item.value ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"}`}>{item.label}</button>)}
    </div>
    {trends.length ? <div className="max-h-[360px] space-y-2 overflow-y-auto" aria-label="Yearly trend chart">
      {trends.map(item => {
        const value = item.summary[metric], display = metric === "averageCtcInr" ? ctc(value) : count(value);
        return <button type="button" key={item.placementYear} aria-pressed={year === item.placementYear} disabled={loading}
          aria-label={`Filter to ${item.placementYear}; ${metrics.find(m => m.value === metric)?.label}: ${display}`}
          onClick={() => onYearChange(item.placementYear)}
          className={`block w-full rounded-xl border px-3 py-3 text-left disabled:opacity-60 ${year === item.placementYear ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-transparent hover:bg-[var(--bg-subtle)]"}`}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="font-semibold">{item.placementYear}</span><span className="text-sm font-medium tabular-nums">{display}</span>
          </div>
          <Bar value={value} max={max}/>
        </button>;
      })}
    </div> : <EmptyPanel>No placement years have been published yet.</EmptyPanel>}
    {metric === "selectedCount" && <p className="text-xs text-[var(--text-muted)]">Selections are summed across reported roles, not unique students.</p>}
    {metric === "averageCtcInr" && <p className="text-xs text-[var(--text-muted)]">Mean annual CTC among roles that disclose it, not a student-weighted average.</p>}
  </section>;
}

function Recruitment({ summary }: { summary: PlacementAnalyticsSummary }) {
  const stages = [
    { label: "Applied", value: summary.appliedCount, color: "var(--accent)" },
    { label: "Shortlisted", value: summary.shortlistedCount, color: "#0d9488" },
    { label: "Selected", value: summary.selectedCount, color: "#16a34a" },
  ];
  return <section className={card + " space-y-5"}>
    <div><h2 className={heading}>Recruitment outcomes</h2><p className={muted + " mt-1"}>Reported applicant, shortlist and selection counts.</p></div>
    {summary.reportedOutcomeRoles ? <>
      <div className="space-y-5">{stages.map(stage => <div key={stage.label} className="space-y-2">
        <div className="flex items-center justify-between gap-4"><span className="text-sm font-semibold">{stage.label}</span><span className="font-bold tabular-nums">{count(stage.value)}</span></div>
        <Bar value={stage.value} max={summary.appliedCount ?? 0} color={stage.color}/>
      </div>)}</div>
      <div className="rounded-xl bg-[var(--accent-soft)] p-4">
        <p className="text-sm font-medium text-[var(--text-secondary)]">Selected / applied</p><p className="mt-1 text-2xl font-bold text-[var(--accent)]">{summary.selectionRatePercent === null ? "N/A" : decimal.format(summary.selectionRatePercent) + "%"}</p>
        {summary.selectionRatePercent === null && <p className="text-xs text-[var(--text-secondary)]">No reported applications to use as a denominator.</p>}
      </div>
    </> : <EmptyPanel>No recruitment outcomes were reported for this selection.</EmptyPanel>}
    <Coverage label="Outcome reporting coverage" reported={summary.reportedOutcomeRoles} total={summary.roleCount}/>
    <p className="text-xs leading-relaxed text-[var(--text-muted)]">A student can appear in more than one role or drive. These are reported role-level totals, not the number or placement rate of unique students.</p>
  </section>;
}

function Compensation({ summary }: { summary: PlacementAnalyticsSummary }) {
  const values = [
    { label: "Lowest CTC", value: summary.minimumCtcInr },
    { label: "Average CTC", value: summary.averageCtcInr },
    { label: "Highest CTC", value: summary.maximumCtcInr },
  ];
  return <section className={card + " space-y-5"}>
    <div className="flex gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><Wallet size={20}/></span><div><h2 className={heading}>Annual compensation</h2><p className={muted}>Disclosed annual CTC in INR</p></div></div>
    <dl className="grid gap-3 sm:grid-cols-3">{values.map(item => <div className="min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4" key={item.label}>
      <dt className="text-xs font-medium text-[var(--text-secondary)]">{item.label}</dt><dd className="mt-1 break-words text-xl font-bold tabular-nums">{ctc(item.value)}</dd>
    </div>)}</dl>
    <Coverage label="CTC reporting coverage" reported={summary.reportedCtcRoles} total={summary.roleCount}/>
    <p className="text-xs text-[var(--text-muted)]">Undisclosed CTC is excluded. The average gives each reported role equal weight; monthly stipends and joining bonuses are not added.</p>
  </section>;
}

function Skills({ skills }: { skills: PlacementAnalytics["topSkills"] }) {
  const max = Math.max(0, ...skills.map(s => s.roleCount));
  return <section className={card + " space-y-5"}>
    <div className="flex gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><Code2 size={20}/></span>
      <div><h2 className={heading}>Most requested skills</h2><p className={muted}>Top 10 by number of roles</p></div></div>
    {skills.length ? <ol className="space-y-3">{skills.map(skill => <li key={skill.skill} className="space-y-1.5">
      <div className="flex justify-between gap-3 text-sm"><span className="min-w-0 break-words font-medium">{skill.skill}</span><span className="shrink-0 font-semibold tabular-nums">{count(skill.roleCount)} {skill.roleCount === 1 ? "role" : "roles"}</span></div>
      <Bar value={skill.roleCount} max={max}/>
    </li>)}</ol> : <EmptyPanel>No structured skills have been published for this selection.</EmptyPanel>}
    <p className="text-xs text-[var(--text-muted)]">Names are grouped without case differences. Each role contributes once per skill.</p>
  </section>;
}

function CompanyBreakdown({ data }: { data: PlacementAnalytics }) {
  return <section className={card + " space-y-4"}>
    <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className={heading}>Company-wise placement statistics</h2><p className={muted + " mt-1"}>Up to 10 companies, ordered by reported selections and then number of roles.</p></div>
      <Link href="/companies" className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline">Company directory <ChevronRight size={16}/></Link></div>
    {data.companies.length ? <>
      <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-secondary)]"><tr>{["Company", "Drives", "Roles", "Reported outcomes", "Selected", "Average CTC", "Highest CTC"].map((col, i) => <th key={col} scope="col" className={`whitespace-nowrap px-4 py-3 ${i ? "text-right" : ""}`}>{col}</th>)}</tr></thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">{data.companies.map(company => {
            const s = company.summary;
            return <tr key={company.companyId}>
              <th scope="row" className="max-w-[260px] px-4 py-3 font-normal"><Link href={`/companies/${company.companyId}?tab=placements`} className="break-words font-semibold text-[var(--accent)] hover:underline">{company.companyName}</Link><div className="text-xs text-[var(--text-muted)]">{company.industry}</div></th>
              <td className="px-4 py-3 text-right tabular-nums">{count(s.driveCount)}</td><td className="px-4 py-3 text-right tabular-nums">{count(s.roleCount)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{count(s.reportedOutcomeRoles)}/{count(s.roleCount)}</td><td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums">{count(s.selectedCount)}</td>
              <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{ctc(s.averageCtcInr)}</td><td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{ctc(s.maximumCtcInr)}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>
      <p className="text-xs text-[var(--text-muted)]">Showing {count(data.companies.length)} of {count(data.summary.companyCount)} companies with structured drives. Companies without outcome records are ordered last.</p>
    </> : <EmptyPanel>No company placement drives for this selection.</EmptyPanel>}
  </section>;
}

export function PlacementAnalyticsDashboard({ initialData, initialError }: { initialData: PlacementAnalytics | null; initialError: string | null }) {
  const [data, setData] = useState(initialData);
  const [year, setYear] = useState<number | null>(initialData?.placementYear ?? null);
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);
  const [metric, setMetric] = useState<Metric>("driveCount");
  const busy = useRef(false);
  async function load(nextYear: number | null) {
    if (busy.current) return;
    busy.current = true;
    setLoading(true); setYear(nextYear); setError(null);
    try { setData(await fetchPlacementAnalytics(nextYear)); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to load placement analytics."); }
    finally { busy.current = false; setLoading(false); }
  }
  const years = [...new Set([...(data?.yearlyTrends.map(t => t.placementYear) ?? []), ...(year === null ? [] : [year])])].sort((a,b) => b-a);
  const s = data?.summary;
  const stats = s ? [
    { label: "Recruiting companies", value: count(s.companyCount), desc: "With structured drives", Icon: Building2 },
    { label: "Placement drives", value: count(s.driveCount), desc: "Published campus events", Icon: CalendarDays },
    { label: "Job roles", value: count(s.roleCount), desc: "Across all listed drives", Icon: BriefcaseBusiness },
    { label: "Reported selections", value: count(s.selectedCount), desc: "Across role-level records", Icon: CheckCircle2 },
  ] : [];
  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-5">
      <div><p className="mb-2 flex items-center gap-2 text-sm font-semibold text-[var(--accent)]"><BarChart3 size={18}/> Campus placement data</p>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Placement analytics</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">Explore recruitment outcomes, compensation and skill demand from published placement records.</p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="block min-w-[160px] space-y-1.5"><span className="block text-xs font-semibold text-[var(--text-secondary)]">Placement year</span>
          <select className="neu-input min-h-11 w-full px-3 py-2.5 text-sm" value={year ?? ""} disabled={loading}
            onChange={e => void load(e.target.value ? Number(e.target.value) : null)}>
            <option value="">All years</option>{years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
        <button type="button" disabled={loading} onClick={() => void load(year)} title="Refresh analytics" aria-label="Refresh analytics"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent)] disabled:opacity-50"><RefreshCw size={17} className={loading ? "animate-spin" : ""}/></button>
      </div>
    </header>
    <p aria-live="polite" className="visually-hidden">{loading ? "Loading analytics" : error ? "Analytics unavailable" : `Showing placement analytics for ${year ?? "all years"}`}</p>
    {loading ? <div role="status" className={card + " flex items-center gap-2"}><RefreshCw size={18} className="animate-spin text-[var(--accent)]"/> Loading placement analytics…</div>
      : error || !data || !s ? <div role="alert" className={card + " space-y-3"}><h2 className={heading}>Could not load placement analytics</h2><p className={muted}>{error || "The backend returned no analytics data."}</p><button type="button" onClick={() => void load(year)} className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white">Retry</button></div>
      : <>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map(({ label, value, desc, Icon }) => <article key={label} className={card + " space-y-3"}>
          <div className="flex items-center justify-between gap-2"><p className="text-sm font-medium text-[var(--text-secondary)]">{label}</p><Icon size={20} className="shrink-0 text-[var(--accent)]" aria-hidden="true"/></div>
          <p className="break-words text-2xl font-extrabold tabular-nums sm:text-3xl">{value}</p><p className="text-xs text-[var(--text-muted)]">{desc}</p>
        </article>)}</div>
        {s.driveCount === 0 && <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-sm text-[var(--text-secondary)]">No placement drives are published for this selection. {years.length > 0 ? "Select another year to explore available statistics." : "Statistics will appear when structured placement drives are added."}</div>}
        <div className="grid gap-5 lg:grid-cols-2"><YearlyTrend trends={data.yearlyTrends} year={year} onYearChange={y => void load(y)} loading={loading} metric={metric} onMetricChange={setMetric}/><Recruitment summary={s}/></div>
        <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"><Compensation summary={s}/><Skills skills={data.topSkills}/></div>
        <CompanyBreakdown data={data}/>
        <p className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] p-4 text-xs text-[var(--text-secondary)]"><Users size={16} className="shrink-0"/>Analytics include past and upcoming drives with published records. Data completeness varies by company and no student identities are included.</p>
      </>}
  </div>;
}
