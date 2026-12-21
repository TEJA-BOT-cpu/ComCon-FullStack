"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Plus, Save, Trash2 } from "lucide-react";
import { Company, CompanyFormPayload } from "@/types/company";
import { Difficulty, EmploymentType, PlacementDrive, PlacementProfile, employmentLabels } from "@/types/placement";
import { companyDraft, profileDraft, profileRequest, driveDraft, driveRequest, emptyDrive, emptyRole, emptyRound, validateStep, type DriveDraft, type RoleDraft, type ProfileDraft, type RoundDraft } from "@/lib/placementDraft";
import { createCompany, updateCompany } from "@/services/companyApi";
import { createPlacementDrive, updatePlacementDrive, deletePlacementDrive, savePlacementProfile } from "@/services/placementApi";
import { ApiRequestError } from "@/services/apiClient";
import { PlacementDetails } from "./PlacementDetails";
import { companyLogoUrl, validateLogoFile } from "@/lib/companyLogo";
import { uploadCompanyLogo, removeCompanyLogo } from "@/services/companyLogoApi";

const steps = ["Company profile", "Drives & roles", "Eligibility", "Recruitment", "Placement results", "Review"];
const hints = [
  "Enter the company’s core profile and optional company-wide information.",
  "Create a drive for each placement year or campus event, then add its individual job roles.",
  "Set eligibility separately for every role. Leave criteria blank if not disclosed.",
  "Add the recruitment rounds in the order they occur.",
  "Record the number of applicants, shortlisted students and selected students. Leave all three blank if unavailable.",
  "Review the company and placement information before saving.",
];
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50";
const secondary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] disabled:opacity-50";
const remove = "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-400 disabled:opacity-50";
const fieldClass = "neu-input block min-h-12 w-full px-3.5 py-3 text-base";
const grid = "grid grid-cols-1 gap-5 sm:grid-cols-2";
const panel = "rounded-2xl border border-[var(--border-subtle)] p-4 sm:p-5";

type FieldProps = { label: string; value: string; onChange: (v: string) => void; type?: string; area?: boolean; max?: number; min?: number; step?: string; maxValue?: number; required?: boolean; placeholder?: string; options?: [string, string][] };
function Field({ label, value, onChange, type = "text", area, max, min, step, maxValue, required, placeholder, options }: FieldProps) {
  return <label className="block min-w-0 space-y-2">
    <span className="block text-sm font-semibold">{label}{required && <span className="text-rose-500"> *</span>}</span>
    {options ? <select className={fieldClass} value={value} onChange={e => onChange(e.target.value)}>{options.map(([v, name]) => <option key={v} value={v}>{name}</option>)}</select>
      : area ? <textarea className={fieldClass + " min-h-24 resize-y"} rows={3} value={value} onChange={e => onChange(e.target.value)} maxLength={max} required={required} placeholder={placeholder}/>
      : <input className={fieldClass} type={type} value={value} onChange={e => onChange(e.target.value)} maxLength={max} min={min} max={maxValue} step={step} required={required} placeholder={placeholder}/>}
  </label>;
}

type Props = { initialCompany?: Company; initialProfile?: PlacementProfile; initialDrives?: PlacementDrive[]; onSaved: (name: string) => void };
export function CompanyWizard({ initialCompany, initialProfile, initialDrives = [], onSaved }: Props) {
  const [company, setCompany] = useState(() => companyDraft(initialCompany));
  const [profile, setProfile] = useState(() => profileDraft(initialProfile));
  const [drives, setDrives] = useState(() => initialDrives.map(driveDraft));
  const [removed, setRemoved] = useState<DriveDraft[]>([]);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [progress, setProgress] = useState("");
  const [confirmedDelete, setConfirmedDelete] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [logoError, setLogoError] = useState("");
  const [removeLogo, setRemoveLogo] = useState(false);
  const previewRef = useRef("");
  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
  }, []);
  function clearLogoSelection() {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = "";
    setLogoPreview(""); setLogoFile(null); setLogoError("");
  }
  function selectLogo(file: File) {
    const message = validateLogoFile(file);
    if (message) { setLogoError(message); return; }
    clearLogoSelection();
    previewRef.current = URL.createObjectURL(file);
    setLogoFile(file); setLogoPreview(previewRef.current); setRemoveLogo(false);
  }
  const preview = logoPreview || (!removeLogo && initialCompany?.hasUploadedLogo
    ? companyLogoUrl(initialCompany.id) : company.logoUrl.trim());
  const checkpoint = useRef({
    companyId: initialCompany?.id,
    uploadedFile: null as File | null,
    hasLogo: Boolean(initialCompany?.hasUploadedLogo),
    companyJson: initialCompany ? JSON.stringify(companyDraft(initialCompany)) : "",
    profileJson: JSON.stringify(profileRequest(profileDraft(initialProfile))),
    drives: new Map(initialDrives.map(d => [`drive-${d.id}`, { id: d.id, json: JSON.stringify(driveRequest(driveDraft(d))) }])),
  });
  const heading = useRef<HTMLHeadingElement>(null);
  const companyField = (key: Exclude<keyof CompanyFormPayload, "featured">, label: string, props: Partial<FieldProps> = {}) =>
    <Field key={key} label={label} value={company[key]} onChange={value => setCompany(p => ({ ...p, [key]: value }))} {...props}/>;
  const profileField = (key: keyof ProfileDraft, label: string, props: Partial<FieldProps> = {}) =>
    <Field key={key} label={label} value={profile[key]} onChange={value => setProfile(p => ({ ...p, [key]: value }))} {...props}/>;
  const changeDrive = (key: string, patch: Partial<DriveDraft>) => setDrives(prev => prev.map(d => d.key === key ? { ...d, ...patch } : d));
  const changeRole = (driveKey: string, roleKey: string, patch: Partial<RoleDraft>) => setDrives(prev => prev.map(d => d.key === driveKey ? { ...d, roles: d.roles.map(r => r.key === roleKey ? { ...r, ...patch } : r) } : d));
  const roleField = (d: DriveDraft, r: RoleDraft, key: Exclude<keyof RoleDraft, "key" | "rounds" | "employmentType">, label: string, props: Partial<FieldProps> = {}) =>
    <Field key={key} label={label} value={r[key]} onChange={value => changeRole(d.key, r.key, { [key]: value })} {...props}/>;
  const roundField = (d: DriveDraft, r: RoleDraft, round: RoundDraft, key: Exclude<keyof RoundDraft, "key" | "difficulty">, label: string, props: Partial<FieldProps> = {}) =>
    <Field key={key} label={label} value={round[key]} onChange={value => changeRole(d.key, r.key, { rounds: r.rounds.map(x => x.key === round.key ? { ...x, [key]: value } : x) })} {...props}/>;
  const showStep = (next: number) => {
    setStep(next); setError(""); heading.current?.focus(); heading.current?.scrollIntoView?.({ block: "start" });
  };
  const move = (next: number) => {
    if (next > step) {
      for (let i = 0; i < next; i++) {
        const err = validateStep(i, company, profile, drives);
        if (err) { showStep(i); setError(err); return; }
      }
    }
    showStep(next);
  };
  const removeDrive = (d: DriveDraft) => {
    if (checkpoint.current.drives.has(d.key)) { setRemoved(prev => [...prev, d]); setConfirmedDelete(false); }
    setDrives(prev => prev.filter(x => x.key !== d.key));
  };
  const undoRemove = (d: DriveDraft) => {
    setRemoved(prev => prev.filter(x => x.key !== d.key)); setDrives(prev => [...prev, d]); setConfirmedDelete(false);
  };
  async function save() {
    if (saving || blocked) return;
    for (let i = 0; i < 5; i++) {
      const err = validateStep(i, company, profile, drives);
      if (err) { showStep(i); setError(err); return; }
    }
    if (removed.length && !confirmedDelete) { setError("Confirm the removal of the listed placement drives before saving."); return; }
    setSaving(true); setError("");
    const c = checkpoint.current;
    let creating = false;
    try {
      const companyJson = JSON.stringify(company);
      if (!c.companyId) {
        setProgress("Creating company…"); creating = true;
        const saved = await createCompany(company);
        c.companyId = saved.id; c.companyJson = companyJson; creating = false;
      } else if (c.companyJson !== companyJson) {
        setProgress("Updating company…"); await updateCompany(c.companyId, company); c.companyJson = companyJson;
      }
      const id = c.companyId;
      const payload = profileRequest(profile);
      const profileJson = JSON.stringify(payload);
      if (c.profileJson !== profileJson) {
        setProgress("Saving company profile…"); await savePlacementProfile(id, payload); c.profileJson = profileJson;
      }
      for (const drive of drives) {
        const request = driveRequest(drive), json = JSON.stringify(request);
        const previous = c.drives.get(drive.key);
        if (previous?.json === json) continue;
        setProgress(`Saving ${drive.title}…`); creating = !previous;
        const saved = previous ? await updatePlacementDrive(id, previous.id, request) : await createPlacementDrive(id, request);
        c.drives.set(drive.key, { id: saved.id, json }); creating = false;
      }
      for (const drive of removed) {
        const saved = c.drives.get(drive.key);
        if (!saved) continue;
        setProgress(`Removing ${drive.title}…`);
        try { await deletePlacementDrive(id, saved.id); }
        catch (err) { if (!(err instanceof ApiRequestError && err.status === 404)) throw err; }
        c.drives.delete(drive.key);
        setRemoved(prev => prev.filter(d => d.key !== drive.key));
      }
      // PUT and DELETE are idempotent, so a network failure here can safely be retried.
      if (logoFile && c.uploadedFile !== logoFile) {
        setProgress("Uploading company logo…"); await uploadCompanyLogo(id, logoFile);
        c.uploadedFile = logoFile; c.hasLogo = true;
      } else if (removeLogo && c.hasLogo) {
        setProgress("Removing uploaded logo…"); await removeCompanyLogo(id);
        c.uploadedFile = null; c.hasLogo = false;
      }
      onSaved(company.name);
    } catch (err) {
      const uncertain = creating && (!(err instanceof ApiRequestError) || err.status === 0 || err.status >= 500);
      if (uncertain) setBlocked(true);
      const detail = err instanceof ApiRequestError && err.fieldErrors ? Object.values(err.fieldErrors).join(" ") : "";
      setError(`${err instanceof Error ? err.message : "Could not save."} ${detail} ${uncertain ? "A creation request may have succeeded. Check Manage Companies before retrying to avoid duplicate entries." : "Your draft is retained. Previously confirmed saves will not be repeated."}`);
    } finally { setSaving(false); setProgress(""); }
  }
  function perRole(render: (d: DriveDraft, r: RoleDraft) => ReactNode) {
    if (!drives.length) return <p className={panel + " text-sm text-[var(--text-secondary)]"}>No placement drives added. You can continue or return to Drives & roles.</p>;
    return drives.map(d => <section key={d.key} className="space-y-4">
      <h3 className="font-bold text-[var(--accent)]">{d.title || "Untitled drive"} · {d.placementYear || "Year not set"}</h3>
      {d.roles.map(r => <div key={r.key} className={panel + " space-y-4"}><h4 className="text-lg font-bold">{r.title || "Untitled role"}</h4>{render(d, r)}</div>)}
    </section>);
  }
  return <div className="space-y-5">
    <nav aria-label="Company editor steps" className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
      {steps.map((label, i) => <button key={label} type="button" aria-current={i === step ? "step" : undefined} disabled={saving} onClick={() => move(i)}
        className={`flex min-h-14 items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-semibold ${i === step ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"}`}>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-xs">{i < step ? <Check size={15}/> : i + 1}</span>{label}
      </button>)}
    </nav>
    <form noValidate onSubmit={e => { e.preventDefault(); if (step === 5) void save(); else move(step + 1); }} className="neu-card space-y-6 p-4 sm:p-7">
      <div><h2 ref={heading} tabIndex={-1} className="scroll-mt-24 text-xl font-bold outline-none sm:text-2xl">{steps[step]}</h2><p className="mt-2 text-sm text-[var(--text-secondary)]">{hints[step]}</p></div>
      {error && <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-400">{error}</div>}
      <fieldset disabled={saving || blocked} className="min-w-0 space-y-6">
        {step === 0 && <>
          <div className={grid}>
            {companyField("name", "Company name", { required: true, max: 200 })}
            {companyField("industry", "Industry", { required: true, max: 150 })}
            {companyField("headquarters", "Headquarters", { required: true, max: 200 })}
            {profileField("foundedYear", "Founded year", { type: "number", min: 1800, maxValue: 2100 })}
            {profileField("companySize", "Company size", { max: 100, placeholder: "e.g. 1,000–5,000 employees" })}
            {companyField("website", "Official website", { type: "url", max: 500 })}
            {profileField("careersUrl", "Careers page URL", { type: "url", max: 500 })}
          </div>
          <section className={panel + " space-y-4"} aria-label="Company logo settings">
            <h3 className="font-bold">Company logo</h3>
            <div className="flex flex-wrap items-center gap-5">
              {preview ? <img src={preview} alt="Company logo preview" className="h-24 w-24 rounded-xl border border-[var(--border-subtle)] bg-white object-contain p-2"/>
                : <div className="flex h-24 w-24 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-2xl font-bold text-[var(--accent)]">{company.name.trim().slice(0, 2).toUpperCase() || "—"}</div>}
              <div className="min-w-0 flex-1 space-y-2">
                <label className="block space-y-2 text-sm font-semibold">
                  <span>{initialCompany?.hasUploadedLogo ? "Replace logo image" : "Upload logo image"}</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="neu-input block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--accent-soft)] file:px-3 file:py-2 file:font-semibold file:text-[var(--accent)]"
                    onChange={e => { const file = e.target.files?.[0]; if (file) selectLogo(file); e.target.value = ""; }}/>
                </label>
                <p className="text-xs text-[var(--text-secondary)]">PNG, JPEG or WebP · max 2 MB · max 2048 × 2048 pixels. Changes are saved on the Review step.</p>
                {logoFile && <p className="break-all text-sm font-semibold">{logoFile.name}</p>}
                {logoError && <p role="alert" className="text-sm text-rose-500">{logoError}</p>}
                <div className="flex flex-wrap gap-2">
                  {logoFile && <button type="button" className={secondary} onClick={clearLogoSelection}>Discard selected image</button>}
                  {!logoFile && initialCompany?.hasUploadedLogo && !removeLogo && <button type="button" className={remove} onClick={() => { setRemoveLogo(true); setLogoError(""); }}><Trash2 size={16}/> Remove uploaded logo</button>}
                  {removeLogo && <button type="button" className={secondary} onClick={() => setRemoveLogo(false)}>Undo logo removal</button>}
                </div>
                {removeLogo && <p className="text-sm text-rose-500">Uploaded logo will be removed when you save.</p>}
              </div>
            </div>
            {companyField("logoUrl", "External logo URL (fallback)", { type: "url", max: 1024 })}
            <p className="text-xs text-[var(--text-secondary)]">An uploaded image takes priority. Clear the external URL too if you want no logo.</p>
          </section>
          {companyField("description", "Company overview", { area: true, required: true, max: 10000 })}
          <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={company.featured} onChange={e => setCompany(p => ({ ...p, featured: e.target.checked }))}/>Feature on the home page</label>
          <details className={panel}><summary className="cursor-pointer font-semibold">General placement information (optional)</summary>
            <p className="my-3 text-sm text-[var(--text-secondary)]">Keep company-wide information here. Existing legacy information remains visible on the company page.</p>
            <div className="space-y-4">
              {companyField("salaryInfo", "General package information", { max: 255 })}
              {companyField("jobRoles", "General job roles", { area: true, max: 5000 })}
              {companyField("requiredSkills", "General required skills", { area: true, max: 5000 })}
              {companyField("eligibilityCriteria", "General eligibility", { area: true, max: 5000 })}
              {companyField("recruitmentProcess", "General recruitment process", { area: true, max: 10000 })}
              {companyField("preparationInfo", "General preparation guidance", { area: true, max: 10000 })}
            </div>
          </details>
        </>}
        {step === 1 && <>
          {!drives.length && <p className={panel + " text-sm text-[var(--text-secondary)]"}>Add a drive to publish structured placement information, or continue with the company profile alone.</p>}
          {drives.map((d, i) => <section key={d.key} className={panel + " space-y-5"}>
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-lg font-bold">Drive {i + 1}</h3><button type="button" className={remove} onClick={() => removeDrive(d)}><Trash2 size={16}/> Remove drive</button></div>
            <div className={grid}>
              <Field label="Drive title" required max={200} value={d.title} onChange={title => changeDrive(d.key, { title })} placeholder="e.g. Campus recruitment"/>
              <Field label="Placement year" required type="number" min={1990} maxValue={2100} value={d.placementYear} onChange={placementYear => changeDrive(d.key, { placementYear })}/>
              <Field label="Drive date" type="date" value={d.driveDate} onChange={driveDate => changeDrive(d.key, { driveDate })}/>
            </div>
            <Field label="Drive notes" area max={10000} value={d.notes} onChange={notes => changeDrive(d.key, { notes })}/>
            {d.roles.map((r, j) => <section key={r.key} className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-bold">Job role {j + 1}</h4><button type="button" disabled={d.roles.length === 1} className={remove} onClick={() => changeDrive(d.key, { roles: d.roles.filter(x => x.key !== r.key) })}><Trash2 size={16}/> Remove role</button></div>
              <div className={grid}>
                {roleField(d, r, "title", "Role title", { required: true, max: 150 })}
                <Field label="Employment type" value={r.employmentType} onChange={v => changeRole(d.key, r.key, { employmentType: v as EmploymentType })} options={Object.entries(employmentLabels)}/>
                {roleField(d, r, "location", "Job location", { max: 200 })}
              </div>
              {roleField(d, r, "description", "Job description", { area: true, max: 10000 })}
              <p className="text-sm font-semibold">Compensation (INR, not lakhs)</p>
              <div className={grid}>
                {roleField(d, r, "annualCtcInr", "Annual CTC (₹)", { type: "number", min: 0, step: "0.01" })}
                {roleField(d, r, "annualBaseSalaryInr", "Annual base salary (₹)", { type: "number", min: 0, step: "0.01" })}
                {roleField(d, r, "joiningBonusInr", "Joining bonus (₹, one-time)", { type: "number", min: 0, step: "0.01" })}
                {roleField(d, r, "monthlyStipendInr", "Monthly stipend (₹)", { type: "number", min: 0, step: "0.01" })}
              </div>
              {roleField(d, r, "skills", "Required skills (comma or newline separated)", { area: true, placeholder: "Java, SQL, Data Structures" })}
              {roleField(d, r, "preparationGuidance", "Role preparation guidance", { area: true, max: 10000 })}
            </section>)}
            <button type="button" className={secondary} disabled={d.roles.length >= 30} onClick={() => changeDrive(d.key, { roles: [...d.roles, emptyRole()] })}><Plus size={17}/> Add job role</button>
          </section>)}
          <button type="button" className={secondary} onClick={() => setDrives(prev => [...prev, emptyDrive()])}><Plus size={17}/> Add placement drive</button>
          {removed.map(d => <div key={d.key} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/30 p-3 text-sm"><span>Scheduled for removal: {d.title}</span><button type="button" className={secondary} onClick={() => undoRemove(d)}>Undo removal</button></div>)}
        </>}
        {step === 2 && perRole((d, r) => <>
          {roleField(d, r, "branches", "Eligible branches (comma or newline separated)", { area: true, placeholder: "CSE, ECE, IT" })}
          <div className={grid}>
            {roleField(d, r, "minimumCgpa", "Minimum CGPA (out of 10)", { type: "number", min: 0, maxValue: 10, step: "0.01" })}
            {roleField(d, r, "minimumPercentage", "Minimum percentage", { type: "number", min: 0, maxValue: 100, step: "0.01" })}
            {roleField(d, r, "graduationYear", "Graduation year", { type: "number", min: 1990, maxValue: 2100 })}
            {roleField(d, r, "maxActiveBacklogs", "Maximum active backlogs", { type: "number", min: 0 })}
          </div>
          {roleField(d, r, "additionalRequirements", "Additional requirements", { area: true, max: 5000 })}
        </>)}
        {step === 3 && perRole((d, r) => <>
          {r.rounds.map((round, i) => <div key={round.key} className="space-y-4 rounded-xl border border-[var(--border-subtle)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><h5 className="font-semibold">Round {i + 1}</h5><div className="flex flex-wrap gap-1">
              <button type="button" className={secondary} disabled={i === 0} onClick={() => { const a = [...r.rounds]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; changeRole(d.key, r.key, { rounds: a }); }}>Move up</button>
              <button type="button" className={remove} onClick={() => changeRole(d.key, r.key, { rounds: r.rounds.filter(x => x.key !== round.key) })}><Trash2 size={16}/> Remove round</button>
            </div></div>
            <div className={grid}>
              {roundField(d, r, round, "name", "Round name", { required: true, max: 150 })}
              {roundField(d, r, round, "roundType", "Round type", { required: true, max: 100, placeholder: "e.g. Online assessment" })}
              {roundField(d, r, round, "durationMinutes", "Duration (minutes)", { type: "number", min: 1, maxValue: 1440 })}
              <Field label="Difficulty" value={round.difficulty} onChange={v => changeRole(d.key, r.key, { rounds: r.rounds.map(x => x.key === round.key ? { ...x, difficulty: v as Difficulty | "" } : x) })} options={[["", "Not disclosed"], ["EASY", "Easy"], ["MEDIUM", "Medium"], ["HARD", "Hard"]]}/>
            </div>
            {roundField(d, r, round, "description", "Round description", { area: true, max: 5000 })}
          </div>)}
          <button type="button" className={secondary} disabled={r.rounds.length >= 30} onClick={() => changeRole(d.key, r.key, { rounds: [...r.rounds, emptyRound()] })}><Plus size={17}/> Add recruitment round</button>
        </>)}
        {step === 4 && perRole((d, r) => <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {roleField(d, r, "appliedCount", "Applied students", { type: "number", min: 0 })}
          {roleField(d, r, "shortlistedCount", "Shortlisted students", { type: "number", min: 0 })}
          {roleField(d, r, "selectedCount", "Selected students", { type: "number", min: 0 })}
        </div>)}
        {step === 5 && <>
          <div className={panel + " space-y-3"}>
            {preview && <img src={preview} alt="Company logo preview" className="h-20 w-20 rounded-xl bg-white object-contain p-2"/>}
            {logoFile && <p className="text-sm font-semibold">Image to upload: {logoFile.name}</p>}
            {removeLogo && <p className="text-sm text-rose-500">Uploaded logo will be removed.</p>}
            <h3 className="text-xl font-bold">{company.name}</h3><p className="text-sm text-[var(--text-secondary)]">{[company.industry, company.headquarters, profile.foundedYear && `Founded ${profile.foundedYear}`, profile.companySize].filter(Boolean).join(" • ")}</p>
            <p className="whitespace-pre-wrap break-words">{company.description}</p>
            {([["Website", company.website], ["Careers page", profile.careersUrl], ["External logo URL", company.logoUrl], ["Package", company.salaryInfo], ["Roles", company.jobRoles], ["Skills", company.requiredSkills], ["Eligibility", company.eligibilityCriteria], ["Recruitment", company.recruitmentProcess], ["Preparation", company.preparationInfo]]).filter(([, v]) => v).map(([label, value]) => <div key={label}><p className="text-sm font-semibold">{label}</p><p className="whitespace-pre-wrap break-words text-sm text-[var(--text-secondary)]">{value}</p></div>)}
            {company.featured && <p className="text-sm font-semibold text-[var(--accent)]">Featured on home page</p>}
          </div>
          <PlacementDetails drives={drives.map(driveRequest)}/>
          {!!removed.length && <div className="space-y-3 rounded-xl border border-rose-500/40 p-4">
            <p className="font-semibold text-rose-600 dark:text-rose-400">These saved placement drives will be permanently deleted:</p><ul className="list-inside list-disc text-sm">{removed.map(d => <li key={d.key}>{d.title} ({d.placementYear})</li>)}</ul>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={confirmedDelete} onChange={e => setConfirmedDelete(e.target.checked)}/>I confirm deletion of these drives and their role information.</label>
          </div>}
        </>}
      </fieldset>
      {progress && <p role="status" className="font-semibold text-[var(--accent)]">{progress}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
        <button type="button" className={secondary} disabled={step === 0 || saving} onClick={() => showStep(step - 1)}><ArrowLeft size={17}/> Back</button>
        <span className="text-sm text-[var(--text-muted)]">Step {step + 1} of {steps.length}</span>
        <button type="submit" className={primary} disabled={saving || blocked}>{step === 5 ? <><Save size={17}/>{saving ? "Saving…" : initialCompany ? "Save changes" : "Create company"}</> : <>Continue <ArrowRight size={17}/></>}</button>
      </div>
    </form>
  </div>;
}
