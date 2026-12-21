import { employmentLabels, PlacementDriveRequest, PlacementRoleRequest } from "@/types/placement";

const rupees = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(value);

function Facts({ values }: { values: [string, string | number | null][] }) {
  const available = values.filter(([, v]) => v !== null && v !== "");
  if (!available.length) return null;
  return <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{available.map(([label, value]) => (
    <div key={label} className="rounded-xl bg-[var(--bg-subtle)] p-3">
      <dt className="text-xs text-[var(--text-muted)]">{label}</dt><dd className="mt-1 break-words font-semibold text-[var(--text-primary)]">{value}</dd>
    </div>
  ))}</dl>;
}
function Copy({ heading, value }: { heading: string; value: string | null }) {
  return value ? <div><h5 className="text-sm font-semibold">{heading}</h5><p className="mt-1 whitespace-pre-wrap break-words text-sm text-[var(--text-secondary)]">{value}</p></div> : null;
}
function Tags({ values }: { values: string[] }) {
  return <ul className="flex flex-wrap gap-2">{values.map(value => <li key={value} className="rounded-lg bg-[var(--accent-soft)] px-3 py-1.5 text-sm font-medium text-[var(--accent)]">{value}</li>)}</ul>;
}
function RoleDetails({ role }: { role: PlacementRoleRequest }) {
  const e = role.eligibility, r = role.placementRecord;
  return <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] p-4 sm:p-5">
    <div><h4 className="text-lg font-bold break-words">{role.title || "Untitled role"}</h4><p className="mt-1 text-sm text-[var(--text-secondary)]">{employmentLabels[role.employmentType]}{role.location ? ` • ${role.location}` : ""}</p></div>
    <Copy heading="Job description" value={role.description} />
    <Facts values={[
      ["Annual CTC", role.annualCtcInr === null ? null : rupees(role.annualCtcInr)],
      ["Annual base salary", role.annualBaseSalaryInr === null ? null : rupees(role.annualBaseSalaryInr)],
      ["Joining bonus (one-time)", role.joiningBonusInr === null ? null : rupees(role.joiningBonusInr)],
      ["Monthly stipend", role.monthlyStipendInr === null ? null : rupees(role.monthlyStipendInr)],
    ]} />
    {!!role.skills.length && <div className="space-y-2"><h5 className="text-sm font-semibold">Required skills</h5><Tags values={role.skills}/></div>}
    {e && <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
      <h5 className="font-bold">Eligibility</h5>
      {!!e.branches.length && <div className="space-y-2"><p className="text-sm text-[var(--text-secondary)]">Eligible branches</p><Tags values={e.branches}/></div>}
      <Facts values={[["Minimum CGPA (out of 10)", e.minimumCgpa], ["Minimum percentage", e.minimumPercentage === null ? null : `${e.minimumPercentage}%`], ["Graduation year", e.graduationYear], ["Maximum active backlogs", e.maxActiveBacklogs]]}/>
      <Copy heading="Additional requirements" value={e.additionalRequirements}/>
    </div>}
    {!!role.rounds.length && <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
      <h5 className="font-bold">Recruitment rounds</h5><ol className="space-y-3">{role.rounds.map((round, i) => <li key={i} className="flex gap-3">
        <span className="h-8 w-8 shrink-0 rounded-full bg-[var(--accent-soft)] text-center text-sm font-bold leading-8 text-[var(--accent)]">{i + 1}</span>
        <div className="min-w-0"><p className="font-semibold">{round.name}</p><p className="text-sm text-[var(--text-secondary)]">{[round.roundType, round.durationMinutes === null ? null : `${round.durationMinutes} min`, round.difficulty].filter(Boolean).join(" • ")}</p>
        {round.description && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-[var(--text-secondary)]">{round.description}</p>}</div>
      </li>)}</ol>
    </div>}
    <Copy heading="Preparation guidance" value={role.preparationGuidance}/>
    {r && <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4"><h5 className="font-bold">Placement results</h5><Facts values={[["Applied", r.appliedCount], ["Shortlisted", r.shortlistedCount], ["Selected", r.selectedCount]]}/></div>}
  </section>;
}
export function PlacementDetails({ drives }: { drives: (PlacementDriveRequest & { id?: number })[] }) {
  if (!drives.length) return <p className="rounded-xl border border-dashed border-[var(--border-subtle)] p-5 text-sm text-[var(--text-secondary)]">No structured placement drives have been published yet.</p>;
  return <div className="space-y-5">{drives.map((drive, i) => <article key={drive.id ?? i} id={drive.id === undefined ? undefined : `drive-${drive.id}`} className="scroll-mt-24 neu-card space-y-4 p-4 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-semibold text-[var(--accent)]">Placement year {drive.placementYear}</p><h3 className="mt-1 break-words text-xl font-bold">{drive.title}</h3>{drive.driveDate && <p className="mt-1 text-sm text-[var(--text-secondary)]">Drive date: {drive.driveDate}</p>}</div><span className="rounded-lg bg-[var(--bg-subtle)] px-3 py-1.5 text-sm">{drive.roles.length} {drive.roles.length === 1 ? "role" : "roles"}</span></div>
    <Copy heading="Drive notes" value={drive.notes}/>{drive.roles.map((role, j) => <RoleDetails key={j} role={role}/>)}
  </article>)}</div>;
}
