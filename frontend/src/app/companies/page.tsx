import Link from "next/link";
import { Building2, Search } from "lucide-react";
import { HomeExplorer } from "@/components/HomeExplorer";
import { PlacementSearchExplorer } from "@/components/PlacementSearchExplorer";
import { fetchCompaniesServer, fetchIndustriesServer } from "@/services/companyApi";
import { searchPlacementsServer } from "@/services/placementSearchApi";

export const dynamic = "force-dynamic";

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<{ view?: string | string[] }> }) {
  const { view } = await searchParams;
  const placementMode = view === "placements";
  const industriesRes = await fetchIndustriesServer();
  const tab = "inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold";
  const active = " border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]";
  const inactive = " border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]";
  const result = placementMode ? await searchPlacementsServer() : null;
  const companies = placementMode ? null : await fetchCompaniesServer();
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-7">
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">{placementMode ? "Find placement roles" : "Company Directory"}</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">{placementMode ? "Search year-specific roles by CTC, skills and your eligibility." : "Explore every recruiting company, including companies without structured placement drives."}</p>
      </header>
      <nav aria-label="Directory search mode" className="mb-7 flex flex-wrap gap-2">
        <Link href="/companies" aria-current={!placementMode ? "page" : undefined} className={tab + (!placementMode ? active : inactive)}><Building2 size={17}/> All companies</Link>
        <Link href="/companies?view=placements" aria-current={placementMode ? "page" : undefined} className={tab + (placementMode ? active : inactive)}><Search size={17}/> Advanced placement search</Link>
      </nav>
      {placementMode && result ? <PlacementSearchExplorer initialResult={result.data} initialError={result.error} industries={industriesRes.data || []}/>
        : <HomeExplorer initialCompanies={companies?.data || null} initialIndustries={industriesRes.data} initialError={companies?.error || null} showFeaturedSplit={false}/>}
    </div>
  );
}
