"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, CalendarDays, GraduationCap, MapPin, Search, SlidersHorizontal } from "lucide-react";
import { employmentLabels } from "@/types/placement";
import { emptyPlacementFilters, PlacementSearchFilters, PlacementSearchResponse, RoleMatch, validatePlacementSearch } from "@/types/placementSearch";
import { searchPlacements } from "@/services/placementSearchApi";

const inputClass = "neu-input block min-h-11 w-full px-3 py-2.5 text-base sm:text-sm";
const secondary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2 text-sm font-semibold disabled:opacity-50";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50";
const currency = (value: number | null) => value === null ? "Not disclosed" : new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2,
}).format(value);

function FilterField({ label, value, change, type = "text", placeholder, maxLength, min, max, step, options }: {
  label: string; value: string; change: (v: string) => void; type?: string; placeholder?: string; maxLength?: number;
  min?: number; max?: number; step?: string; options?: [string, string][];
}) {
  return <label className="block min-w-0 space-y-1.5">
    <span className="block text-sm font-semibold">{label}</span>
    {options ? <select className={inputClass} value={value} onChange={e => change(e.target.value)}>{options.map(([v, title]) => <option value={v} key={v}>{title}</option>)}</select>
      : <input className={inputClass} type={type} value={value} onChange={e => change(e.target.value)}
        placeholder={placeholder} maxLength={maxLength} min={min} max={max} step={step}/>}
  </label>;
}
function MatchCard({ match }: { match: RoleMatch }) {
  const eligibility: string[] = [];
  if (match.minimumCgpa !== null) eligibility.push(`CGPA ≥ ${match.minimumCgpa}`);
  if (match.minimumPercentage !== null) eligibility.push(`Percentage ≥ ${match.minimumPercentage}%`);
  if (match.graduationYear !== null) eligibility.push(`Graduation ${match.graduationYear}`);
  if (match.maxActiveBacklogs !== null) eligibility.push(`Up to ${match.maxActiveBacklogs} active backlogs`);
  return <article className="neu-card flex flex-col gap-4 p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="rounded-lg bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">{match.placementYear} placement</span>
      <span className="text-xs font-medium text-[var(--text-secondary)]">{employmentLabels[match.employmentType]}</span>
    </div>
    <div><h3 className="break-words text-xl font-bold">{match.roleTitle}</h3><p className="mt-1 text-base font-semibold text-[var(--accent)]">{match.companyName}</p>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">{match.industry} · {match.headquarters}</p></div>
    <div className="space-y-1.5 text-sm text-[var(--text-secondary)]">
      <p className="flex gap-2"><BriefcaseBusiness size={16} className="shrink-0"/><span className="break-words">{match.driveTitle}</span></p>
      {match.location && <p className="flex gap-2"><MapPin size={16} className="shrink-0"/><span>{match.location}</span></p>}
      {match.driveDate && <p className="flex gap-2"><CalendarDays size={16} className="shrink-0"/><span>{match.driveDate}</span></p>}
    </div>
    <div className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--bg-subtle)] p-3">
      <div><p className="text-xs text-[var(--text-muted)]">Annual CTC</p><p className="mt-1 break-words text-base font-bold">{currency(match.annualCtcInr)}</p></div>
      <div><p className="text-xs text-[var(--text-muted)]">Monthly stipend</p><p className="mt-1 break-words text-base font-bold">{currency(match.monthlyStipendInr)}</p></div>
    </div>
    <div className="space-y-2"><h4 className="flex items-center gap-1.5 text-sm font-semibold"><GraduationCap size={17}/> Recorded eligibility</h4>
      {match.eligibleBranches.length > 0 && <p className="break-words text-sm text-[var(--text-secondary)]">Branches: {match.eligibleBranches.join(", ")}</p>}
      {eligibility.length ? <p className="text-sm text-[var(--text-secondary)]">{eligibility.join(" · ")}</p> :
        !match.eligibleBranches.length && <p className="text-sm text-[var(--text-muted)]">Not disclosed</p>}
      {match.additionalRequirements && <p className="line-clamp-3 whitespace-pre-line text-sm text-[var(--text-secondary)]">{match.additionalRequirements}</p>}
    </div>
    <div className="space-y-2"><h4 className="text-sm font-semibold">Required skills</h4>
      {match.skills.length ? <ul className="flex flex-wrap gap-1.5">{match.skills.map(skill => <li key={skill} className="max-w-full break-words rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent)]">{skill}</li>)}</ul> : <p className="text-sm text-[var(--text-muted)]">Not disclosed</p>}
    </div>
    <div className="mt-auto border-t border-[var(--border-subtle)] pt-4"><Link href={`/companies/${match.companyId}?tab=placements#drive-${match.driveId}`} className={primary}>View placement details <ArrowRight size={15}/></Link></div>
  </article>;
}

interface Props { initialResult: PlacementSearchResponse | null; initialError: string | null; industries: string[] }
export function PlacementSearchExplorer({ initialResult, initialError, industries }: Props) {
  const [draft, setDraft] = useState<PlacementSearchFilters>({ ...emptyPlacementFilters });
  const [applied, setApplied] = useState<PlacementSearchFilters>({ ...emptyPlacementFilters });
  const [result, setResult] = useState(initialResult);
  const [requestError, setRequestError] = useState(initialError);
  const [validationError, setValidationError] = useState("");
  const [loading, setLoading] = useState(false);
  const lastRequest = useRef({ filters: { ...emptyPlacementFilters }, page: 0 });
  const busy = useRef(false);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const field = (key: keyof PlacementSearchFilters, label: string, props: Partial<Parameters<typeof FilterField>[0]> = {}) =>
    <FilterField key={key} label={label} value={draft[key]} change={value => { setDraft(prev => ({ ...prev, [key]: value })); setValidationError(""); }} {...props}/>;

  async function run(filters: PlacementSearchFilters, page = 0) {
    if (busy.current) return;
    const invalid = validatePlacementSearch(filters);
    if (invalid) { setValidationError(invalid); return; }
    busy.current = true;
    lastRequest.current = { filters: { ...filters }, page };
    setLoading(true); setValidationError(""); setRequestError(null);
    try {
      const data = await searchPlacements(filters, page);
      setResult(data); setApplied({ ...filters });
      resultHeading.current?.scrollIntoView?.({ block: "nearest" });
    } catch (error) {
      setResult(null);
      setRequestError(error instanceof Error ? error.message : "Unable to load placement roles.");
    } finally { busy.current = false; setLoading(false); }
  }
  const hasUnsubmitted = JSON.stringify(draft) !== JSON.stringify(applied);
  const active = Object.entries(applied).filter(([, v]) => v.trim()).length;
  return <div className="space-y-6 lg:grid lg:grid-cols-[minmax(280px,320px)_minmax(0,1fr)] lg:items-start lg:gap-7 lg:space-y-0">
    <form className="neu-card space-y-5 p-5" noValidate onSubmit={e => { e.preventDefault(); void run(draft); }}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-bold"><SlidersHorizontal size={19}/> Filters</h2>
        <button type="button" className="text-sm font-semibold text-[var(--accent)] disabled:opacity-50" disabled={loading} onClick={() => { setDraft({ ...emptyPlacementFilters }); void run({ ...emptyPlacementFilters }); }}>Clear all</button>
      </div>
      {validationError && <p role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-600 dark:text-rose-400">{validationError}</p>}
      <fieldset disabled={loading} className="min-w-0 space-y-5">
        <div className="space-y-3">
          {field("q", "Keyword", { placeholder: "Company, role, skill, location…", maxLength: 200 })}
          {field("industry", "Industry", { options: [["", "All industries"], ...industries.map(i => [i, i] as [string, string])] })}
          {field("role", "Job role", { placeholder: "Software engineer", maxLength: 150 })}
          {field("location", "Job location", { placeholder: "Hyderabad", maxLength: 200 })}
        </div>
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <h3 className="text-sm font-bold text-[var(--accent)]">Placement & compensation</h3>
          {field("placementYear", "Placement year", { type: "number", min: 1990, max: 2100, placeholder: "2027" })}
          {field("employmentType", "Employment type", { options: [["", "Any type"], ...Object.entries(employmentLabels)] })}
          <p className="text-xs text-[var(--text-secondary)]">Enter annual CTC in rupees, not lakhs.</p>
          <div className="grid grid-cols-2 gap-2">
            {field("minCtc", "Min CTC (₹)", { type: "number", min: 0, step: "0.01", placeholder: "600000" })}
            {field("maxCtc", "Max CTC (₹)", { type: "number", min: 0, step: "0.01" })}
          </div>
          {field("skills", "Required skills", { placeholder: "Java, SQL, React", maxLength: 2020 })}
          <p className="text-xs text-[var(--text-muted)]">Comma-separated skills must all match the same role, using their recorded names.</p>
        </div>
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <h3 className="text-sm font-bold text-[var(--accent)]">Your eligibility</h3>
          {field("branch", "Your branch", { placeholder: "CSE", maxLength: 100 })}
          <div className="grid grid-cols-2 gap-2">
            {field("cgpa", "Your CGPA", { type: "number", min: 0, max: 10, step: "0.01", placeholder: "8.0" })}
            {field("percentage", "Your percentage", { type: "number", min: 0, max: 100, step: "0.01" })}
            {field("graduationYear", "Graduation year", { type: "number", min: 1990, max: 2100, placeholder: "2027" })}
            {field("backlogs", "Active backlogs", { type: "number", min: 0, placeholder: "0" })}
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-muted)]">Roles with undisclosed criteria are excluded when you filter by that criterion. Branch names match the published names, ignoring case.</p>
        </div>
      </fieldset>
      <button type="submit" disabled={loading} className={primary + " w-full"}><Search size={17}/>{loading ? "Searching…" : "Search placement roles"}</button>
      {hasUnsubmitted && !loading && <p className="text-xs text-[var(--text-secondary)]">Apply your filters to update the results.</p>}
    </form>
    <section aria-label="Placement search results" className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><h2 ref={resultHeading} className="text-2xl font-bold">Matching placement roles</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]" aria-live="polite">{loading ? "Searching…" : result ? `${result.totalElements} ${result.totalElements === 1 ? "role" : "roles"} found${active ? ` · ${active} filters applied` : ""}` : "Results unavailable"}</p>
        </div>
      </div>
      <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">Results are matches to published placement data, including past drives. Matching filters do not guarantee eligibility or that recruitment is currently open. Review the full company criteria before applying.</p>
      {loading ? <p role="status" className="neu-card p-6 text-sm">Loading matching roles…</p>
        : requestError ? <div role="alert" className="neu-card space-y-3 p-5"><p className="font-semibold">Could not load placement roles</p><p className="text-sm text-[var(--text-secondary)]">{requestError}</p><button className={secondary} type="button" onClick={() => void run(lastRequest.current.filters, lastRequest.current.page)}>Retry search</button></div>
        : result && result.items.length ? <>
          <div className="grid gap-4 xl:grid-cols-2">{result.items.map(match => <MatchCard key={match.roleId} match={match}/>)}</div>
          <nav aria-label="Search result pages" className="flex flex-wrap items-center justify-between gap-3">
            <button disabled={result.page === 0} type="button" className={secondary} onClick={() => void run(applied, result.page - 1)}><ArrowLeft size={15}/> Previous</button>
            <span className="text-sm text-[var(--text-secondary)]">Page {result.page + 1} of {result.totalPages}</span>
            <button disabled={result.page + 1 >= result.totalPages} type="button" className={secondary} onClick={() => void run(applied, result.page + 1)}>Next <ArrowRight size={15}/></button>
          </nav>
        </> : <div className="neu-card space-y-2 p-6"><h3 className="font-bold">No matching placement roles</h3><p className="text-sm text-[var(--text-secondary)]">Try fewer filters or a different year. Companies without structured drives are still available in the company directory.</p><button type="button" className={secondary} onClick={() => { setDraft({ ...emptyPlacementFilters }); void run({ ...emptyPlacementFilters }); }}>Reset filters</button></div>}
    </section>
  </div>;
}
