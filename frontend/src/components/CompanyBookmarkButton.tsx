"use client";

import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { fetchSavedStatus, removeCompanyBookmark, saveCompanyBookmark } from "@/services/studentApi";

export function CompanyBookmarkButton({ companyId }: { companyId: number }) {
  const [status, setStatus] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    fetchSavedStatus(companyId).then(result => { if (active) { setStatus(result.saved); setError(""); } })
      .catch(err => { if (active) setError(err instanceof Error ? err.message : "Unable to check saved company."); });
    return () => { active = false; };
  }, [companyId, retry]);
  async function toggle() {
    if (status === null) { setError(""); setRetry(v => v + 1); return; }
    setBusy(true); setError("");
    try {
      if (status) await removeCompanyBookmark(companyId); else await saveCompanyBookmark(companyId);
      setStatus(!status);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update saved company."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-1">
    <button type="button" onClick={() => void toggle()} aria-pressed={status === true}
      disabled={busy || (status === null && !error)}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5 text-sm font-semibold disabled:opacity-50">
      {status ? <BookmarkCheck size={18}/> : <Bookmark size={18}/>}
      {busy ? "Saving…" : status === null ? error ? "Retry saved status" : "Checking saved status…" : status ? "Saved · Remove" : "Save company"}
    </button>
    {error && <p role="alert" className="max-w-64 text-xs text-rose-500">{error}</p>}
  </div>;
}
