"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, GraduationCap, RefreshCw, Save, Trash2 } from "lucide-react";
import type { SavedCompany, StudentProfile, StudentRecommendation, StudentRecommendations } from "@/types/student";
import { employmentLabels } from "@/types/placement";
import { resolveCompanyLogo } from "@/lib/companyLogo";
import { clearStudentProfile, fetchSavedCompanies, fetchStudentProfile, fetchStudentRecommendations, removeCompanyBookmark, saveStudentProfile } from "@/services/studentApi";

const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50";
const secondary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm font-semibold disabled:opacity-50";
const field = "neu-input block w-full min-h-11 px-3 py-2.5 text-sm";
const errorText = (e: unknown) => e instanceof Error ? e.message : "Something went wrong. Please retry.";

function ProfileEditor({ profile, onSave, onClear }: { profile: StudentProfile; onSave: (p: StudentProfile) => void; onClear: () => void }) {
  const [branch, setBranch] = useState(profile.branch ?? "");
  const [year, setYear] = useState(profile.graduationYear?.toString() ?? "");
  const [cgpa, setCgpa] = useState(profile.cgpa?.toString() ?? "");
  const [percentage, setPercentage] = useState(profile.percentage?.toString() ?? "");
  const [backlogs, setBacklogs] = useState(profile.activeBacklogs?.toString() ?? "");
  const [skills, setSkills] = useState(profile.skills.join(", "));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const valid = (value: string, min: number, max: number, whole = false) =>
    value === "" || (whole ? /^\d+$/ : /^\d+(\.\d{1,2})?$/).test(value) && Number(value) >= min && Number(value) <= max;
  function numeric(value: string) { return value === "" ? null : Number(value); }
  async function save(e: FormEvent) {
    e.preventDefault(); setError("");
    const unique = new Map<string, string>();
    for (const raw of skills.split(/[,\n]/)) {
      const skill = raw.trim();
      if (skill && !unique.has(skill.toLowerCase())) unique.set(skill.toLowerCase(), skill);
    }
    const tags = [...unique.values()];
    if (branch.trim().length > 100 || tags.length > 30 || tags.some(s => s.length > 100)) {
      setError("Branch and skills must be at most 100 characters each; enter at most 30 distinct skills."); return;
    }
    if (!valid(year, 1990, 2100, true) || !valid(cgpa, 0, 10) || !valid(percentage, 0, 100) || !valid(backlogs, 0, 2147483647, true)) {
      setError("Enter a valid graduation year, CGPA (0–10), percentage (0–100) and non-negative whole-number backlog count. Decimals may have two places."); return;
    }
    setSaving(true);
    try { onSave(await saveStudentProfile({ branch: branch.trim() || null, graduationYear: numeric(year), cgpa: numeric(cgpa), percentage: numeric(percentage), activeBacklogs: numeric(backlogs), skills: tags })); }
    catch (err) { setError(errorText(err)); }
    finally { setSaving(false); }
  }
  async function clear() {
    setSaving(true); setError("");
    try {
      await clearStudentProfile();
      setBranch(""); setYear(""); setCgpa(""); setPercentage(""); setBacklogs(""); setSkills(""); setConfirmClear(false);
      onClear();
    } catch (err) { setError(errorText(err)); }
    finally { setSaving(false); }
  }
  return <section className="neu-card space-y-5 p-4 sm:p-6" aria-labelledby="academic-profile">
    <div><h2 id="academic-profile" className="flex items-center gap-2 text-xl font-bold"><GraduationCap size={22}/> Academic profile</h2>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">Optional, private information. Leave unknown values blank. Use branch names as listed on placement drives.</p></div>
    {error && <p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-sm text-rose-500">{error}</p>}
    <form onSubmit={save} noValidate>
      <fieldset disabled={saving} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-semibold">Branch<input className={field} value={branch} maxLength={100} placeholder="e.g. CSE" onChange={e => setBranch(e.target.value)}/></label>
          <label className="space-y-1.5 text-sm font-semibold">Graduation year<input type="number" min={1990} max={2100} className={field} value={year} onChange={e => setYear(e.target.value)} placeholder="e.g. 2027"/></label>
          <label className="space-y-1.5 text-sm font-semibold">CGPA (out of 10)<input className={field} type="number" min={0} max={10} step="0.01" value={cgpa} onChange={e => setCgpa(e.target.value)} placeholder="e.g. 8.50"/></label>
          <label className="space-y-1.5 text-sm font-semibold">Percentage (out of 100)<input type="number" min={0} max={100} step="0.01" className={field} value={percentage} onChange={e => setPercentage(e.target.value)} placeholder="If officially known"/></label>
          <label className="space-y-1.5 text-sm font-semibold">Active backlogs<input type="number" min={0} step="1" className={field} value={backlogs} onChange={e => setBacklogs(e.target.value)} placeholder="Enter 0 if none"/></label>
        </div>
        <label className="block space-y-1.5 text-sm font-semibold">Technical skills<textarea className={field + " min-h-24 resize-y"} rows={3} value={skills} onChange={e => setSkills(e.target.value)} placeholder="Java, SQL, React, Data Structures"/></label>
        <p className="text-xs text-[var(--text-muted)]">Separate up to 30 skills with commas or new lines. Skill coverage uses exact, case-insensitive names.</p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className={primary}><Save size={16}/> {saving ? "Saving…" : "Save and refresh matches"}</button>
          <button type="button" className={secondary} onClick={() => setConfirmClear(v => !v)}><Trash2 size={16}/> Clear academic profile</button>
        </div>
        {confirmClear && <div className="space-y-2 rounded-xl border border-rose-500/30 p-3">
          <p className="text-sm">Delete your saved academic information and skills? Your company bookmarks will remain.</p>
          <div className="flex flex-wrap gap-2"><button type="button" className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white" onClick={() => void clear()}>Confirm clear</button><button type="button" className={secondary} onClick={() => setConfirmClear(false)}>Cancel</button></div>
        </div>}
      </fieldset>
    </form>
  </section>;
}

const statusLabels = { MEETS_LISTED_CRITERIA: "Meets listed criteria", REVIEW_REQUIRED: "Review required", NOT_ELIGIBLE: "Does not meet listed criteria" };
const statusStyles = { MEETS_LISTED_CRITERIA: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400", REVIEW_REQUIRED: "bg-amber-500/10 text-amber-700 dark:text-amber-400", NOT_ELIGIBLE: "bg-rose-500/10 text-rose-600 dark:text-rose-400" };

function RecommendationCard({ match }: { match: StudentRecommendation }) {
  const { role, eligibilityStatus, skillMatchPercent, matchedSkills, skillsToReview, reasons } = match;
  return <article className="neu-card flex flex-col gap-4 p-4 sm:p-5">
    <div className="space-y-2">
      <span className={"inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold " + statusStyles[eligibilityStatus]}>{statusLabels[eligibilityStatus]}</span>
      <p className="text-sm font-semibold text-[var(--accent)]">{role.companyName} · {role.placementYear}</p>
      <h3 className="break-words text-lg font-bold">{role.roleTitle}</h3>
      <p className="text-xs text-[var(--text-secondary)]">{[employmentLabels[role.employmentType], role.location, role.driveDate && `Drive: ${role.driveDate}`].filter(Boolean).join(" · ")}</p>
    </div>
    <ul className="list-inside list-disc space-y-1 text-sm text-[var(--text-secondary)]">{reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-1 text-sm"><span className="font-semibold">Skill coverage</span><span className="font-semibold text-[var(--accent)]">{skillMatchPercent === null ? "Not enough skill data" : `${skillMatchPercent}%`}</span></div>
      {skillMatchPercent !== null && <div role="progressbar" aria-label="Required skills listed in your profile" aria-valuenow={skillMatchPercent} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-[var(--bg-subtle)]"><div className="h-full rounded-full bg-[var(--accent)]" style={{ width: skillMatchPercent + "%" }}/></div>}
      {matchedSkills.length > 0 && <p className="break-words text-sm"><span className="font-semibold">Matched:</span> {matchedSkills.join(", ")}</p>}
      {skillsToReview.length > 0 && <p className="break-words text-sm"><span className="font-semibold">Not listed in your profile:</span> {skillsToReview.join(", ")}</p>}
      {!role.skills.length && <p className="text-sm text-[var(--text-muted)]">Required skills have not been disclosed.</p>}
    </div>
    <Link href={`/companies/${role.companyId}?tab=placements#drive-${role.driveId}`} className={secondary + " mt-auto self-start"}>View placement drive <ArrowRight size={15}/></Link>
  </article>;
}

function SavedCompanies({ companies, onRemove }: { companies: SavedCompany[]; onRemove: (id: number) => void }) {
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");
  async function remove(id: number) {
    setBusy(id); setError("");
    try { await removeCompanyBookmark(id); onRemove(id); }
    catch (err) { setError(errorText(err)); }
    finally { setBusy(null); }
  }
  return <section className="neu-card space-y-4 p-4 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-xl font-bold"><Bookmark size={20}/> Saved companies ({companies.length})</h2><Link className="text-sm font-semibold text-[var(--accent)]" href="/companies">Browse companies</Link></div>
    {error && <p role="alert" className="text-sm text-rose-500">{error}</p>}
    {!companies.length && <p className="text-sm text-[var(--text-secondary)]">Open any company detail page and select Save company to bookmark it here.</p>}
    <ul className="divide-y divide-[var(--border-subtle)]">{companies.map(c => <li key={c.id} className="flex items-center gap-3 py-3">
      {resolveCompanyLogo(c) ? <img alt="" src={resolveCompanyLogo(c) || undefined} className="h-10 w-10 shrink-0 rounded-lg bg-white object-contain p-1"/> : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-sm font-bold text-[var(--accent)]">{c.name.slice(0,2).toUpperCase()}</span>}
      <div className="min-w-0 flex-1"><Link href={`/companies/${c.id}`} className="block truncate font-semibold hover:text-[var(--accent)]">{c.name}</Link><p className="truncate text-xs text-[var(--text-muted)]">{c.industry} · {c.headquarters}</p></div>
      <button type="button" aria-label={`Remove ${c.name} from saved companies`} disabled={busy !== null} onClick={() => void remove(c.id)} className="rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"><Trash2 size={17}/></button>
    </li>)}</ul>
  </section>;
}

const emptyProfile: StudentProfile = { branch: null, graduationYear: null, cgpa: null, percentage: null, activeBacklogs: null, skills: [] };
type AccountResult = { profile: StudentProfile; saved: SavedCompany[] } | { error: string };
export function StudentDashboard({ name }: { name: string }) {
  const [account, setAccount] = useState<AccountResult | null>(null);
  const [retry, setRetry] = useState(0);
  const [year, setYear] = useState("");
  const [page, setPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<{ key: string; data?: StudentRecommendations; error?: string } | null>(null);
  const key = year + ":" + page + ":" + refresh;
  useEffect(() => {
    let active = true;
    Promise.all([fetchStudentProfile(), fetchSavedCompanies()])
      .then(([profile, saved]) => { if (active) setAccount({ profile, saved }); })
      .catch(err => { if (active) setAccount({ error: errorText(err) }); });
    return () => { active = false; };
  }, [retry]);
  useEffect(() => {
    let active = true;
    fetchStudentRecommendations(year, page)
      .then(data => { if (active) setResult({ key, data }); })
      .catch(err => { if (active) setResult({ key, error: errorText(err) }); });
    return () => { active = false; };
  }, [year, page, key]);
  function profileChanged(profile: StudentProfile, message: string) {
    setAccount(old => old && "profile" in old ? { ...old, profile } : old);
    setNotice(message); setPage(0); setRefresh(v => v + 1);
  }
  const current = result?.key === key ? result : null;
  const data = current?.data;
  const availableYears = result?.data?.availableYears ?? [];
  return <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
    <header className="space-y-2"><Link href="/profile" className="text-sm font-semibold text-[var(--accent)]">My profile</Link><h1 className="text-3xl font-extrabold">My placements</h1><p className="text-sm text-[var(--text-secondary)]">Welcome, {name}. Track companies and compare your profile with published placement requirements.</p></header>
    {notice && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-600 dark:text-emerald-400">{notice}</p>}
    {!account ? <p role="status" className="neu-card p-5">Loading your profile…</p> : "error" in account ? <div role="alert" className="neu-card space-y-2 p-5"><p>{account.error}</p><button type="button" className={secondary} onClick={() => { setAccount(null); setRetry(v => v + 1); }}>Retry profile</button></div>
      : <div className="grid items-start gap-5 lg:grid-cols-5"><div className="lg:col-span-3"><ProfileEditor key={JSON.stringify(account.profile)} profile={account.profile} onSave={p => profileChanged(p, "Academic profile saved.")} onClear={() => profileChanged(emptyProfile, "Academic profile cleared.")}/></div><div className="lg:col-span-2"><SavedCompanies companies={account.saved} onRemove={id => setAccount(old => old && "saved" in old ? { ...old, saved: old.saved.filter(c => c.id !== id) } : old)}/></div></div>}
    <section className="space-y-5" aria-labelledby="matches-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h2 id="matches-heading" className="text-2xl font-bold">Placement recommendations</h2><p className="mt-1 max-w-2xl text-sm text-[var(--text-secondary)]">Based on published requirements, not an official eligibility decision. Historical drives may no longer be open.</p></div>
        <div className="flex flex-wrap items-end gap-2"><label className="space-y-1 text-sm font-semibold">Placement year<select className={field} value={year} onChange={e => { setYear(e.target.value); setPage(0); }}><option value="">Latest published year</option>{availableYears.map(y => <option key={y} value={y}>{y}</option>)}</select></label><button type="button" className={secondary} onClick={() => setRefresh(v => v + 1)}><RefreshCw size={16}/> Refresh</button></div>
      </div>
      {!current ? <p role="status" className="neu-card p-5">Loading your matches…</p> : current.error ? <div role="alert" className="neu-card p-5">{current.error}</div> : data && <>
        <div className="grid gap-3 sm:grid-cols-3">
          {([[data.meetsCriteriaCount, "Meets listed criteria", "text-emerald-600 dark:text-emerald-400"], [data.reviewRequiredCount,"Review required","text-amber-600 dark:text-amber-400"], [data.notEligibleCount, "Does not meet criteria", "text-rose-600 dark:text-rose-400"]] as const).map(([count, label, color]) => <div className="neu-card p-4" key={label}><p className={"text-3xl font-bold " + color}>{count}</p><p className="mt-1 text-sm text-[var(--text-secondary)]">{label}</p></div>)}
        </div>
        <p className="text-sm text-[var(--text-secondary)]">{data.placementYear === null ? "No published placement drives" : `Placement year ${data.placementYear} · ${data.totalElements} roles`}</p>
        {data.items.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{data.items.map(match => <RecommendationCard key={match.role.roleId} match={match}/>)}</div> : <p className="neu-card p-5 text-sm text-[var(--text-secondary)]">No roles are available for this year and page.</p>}
        {data.totalPages > 1 && <div className="flex flex-wrap items-center justify-between gap-2"><button type="button" className={secondary} disabled={page === 0} onClick={() => setPage(p => p - 1)}>Previous</button><span className="text-sm">Page {data.page + 1} of {data.totalPages}</span><button type="button" className={secondary} disabled={page + 1 >= data.totalPages} onClick={() => setPage(p => p + 1)}>Next</button></div>}
      </>}
    </section>
  </div>;
}
