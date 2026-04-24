import { getServiceLabel, getServiceDescription, ROMAGNA_COVERAGE_AREAS, calculatePlatformFee } from "@/lib/cohost-marketplace";
import type { ServicePackage } from "@/lib/cohost-marketplace";

// Sample co-host profiles
const sampleProfiles = [
  {
    id: "ch-1",
    displayName: "Giulia Marini",
    bio: "Property manager professionista con 8 anni di esperienza nella gestione di appartamenti turistici in Romagna. Specializzata in comunicazione ospiti e compliance italiana.",
    coverageArea: "Forlì-Cesena",
    servicePackages: ["full_management", "compliance_only"] as ServicePackage[],
    portfolioSize: 12,
    yearsExperience: 8,
    rating: 4.9,
    isVerified: true,
    totalMatches: 15,
  },
  {
    id: "ch-2",
    displayName: "Alessandro Conti",
    bio: "Ex-albergatore con passione per l'ospitalità. Offro servizi di check-in personalizzato e accoglienza ospiti nella zona di Forlì e Bertinoro.",
    coverageArea: "Forlì",
    servicePackages: ["check_in_only", "cleaning_only"] as ServicePackage[],
    portfolioSize: 5,
    yearsExperience: 3,
    rating: 4.7,
    isVerified: true,
    totalMatches: 7,
  },
  {
    id: "ch-3",
    displayName: "Francesca Ricci",
    bio: "Team di pulizia professionale specializzato in alloggi turistici. Servizio rapido e checklist dettagliate. Disponibili 7/7.",
    coverageArea: "Forlì-Cesena, Ravenna",
    servicePackages: ["cleaning_only"] as ServicePackage[],
    portfolioSize: 22,
    yearsExperience: 5,
    rating: 4.8,
    isVerified: false,
    totalMatches: 20,
  },
];

const sampleMatches = [
  {
    id: "match-1",
    ownerName: "Marco Rossi",
    coHostName: "Giulia Marini",
    serviceType: "full_management" as ServicePackage,
    commissionType: "percent" as const,
    commissionValue: 20,
    status: "active",
    propertyCount: 2,
  },
  {
    id: "match-2",
    ownerName: "Laura Bianchi",
    coHostName: "Francesca Ricci",
    serviceType: "cleaning_only" as ServicePackage,
    commissionType: "fixed" as const,
    commissionValue: 60,
    status: "active",
    propertyCount: 1,
  },
];

const matchStatusLabels: Record<string, { label: string; color: string }> = {
  pending: { label: "In attesa", color: "bg-amber-100 text-amber-700" },
  active: { label: "Attivo", color: "bg-emerald-100 text-emerald-700" },
  paused: { label: "In pausa", color: "bg-slate-100 text-slate-700" },
  terminated: { label: "Terminato", color: "bg-red-100 text-red-700" },
};

export default function CoHostPage() {
  const exampleFee = calculatePlatformFee(20, "percent", 3000, 7.5);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Co-Host Marketplace</h1>
        <p className="mt-2 text-sm text-slate-500">
          Trova co-host esperti in Romagna o offri i tuoi servizi. Matchmaking, accordi e commissioni automatiche.
        </p>
      </div>

      {/* Platform Stats */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Co-host attivi</p>
          <p className="mt-2 text-3xl font-bold text-indigo-600">{sampleProfiles.length}</p>
          <p className="mt-1 text-sm text-slate-500">nella rete Romagna</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Collaborazioni attive</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">{sampleMatches.filter((m) => m.status === "active").length}</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Zone coperte</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{ROMAGNA_COVERAGE_AREAS.length}</p>
        </div>
      </section>

      {/* Co-Host Profiles */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Co-host disponibili</h2>
        {sampleProfiles.map((profile) => (
          <article key={profile.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold text-slate-900">{profile.displayName}</h3>
                  {profile.isVerified && (
                    <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">✓ Verificato</span>
                  )}
                </div>
                <p className="mt-0.5 text-sm text-slate-500">{profile.coverageArea} · {profile.yearsExperience} anni esperienza · {profile.portfolioSize} proprietà</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-amber-600">★ {profile.rating}</p>
                <p className="text-xs text-slate-400">{profile.totalMatches} collaborazioni</p>
              </div>
            </div>

            <p className="mt-3 text-sm text-slate-600">{profile.bio}</p>

            <div className="mt-3 flex flex-wrap gap-2">
              {profile.servicePackages.map((pkg) => (
                <div key={pkg} className="rounded-xl bg-indigo-50 px-3 py-2">
                  <p className="text-xs font-semibold text-indigo-700">{getServiceLabel(pkg)}</p>
                  <p className="mt-0.5 text-xs text-indigo-500">{getServiceDescription(pkg).substring(0, 80)}…</p>
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>

      {/* Active Matches */}
      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Collaborazioni attive</h2>
          <div className="mt-4 space-y-3">
            {sampleMatches.map((match) => (
              <div key={match.id} className="rounded-xl border border-slate-100 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{match.ownerName} ↔ {match.coHostName}</p>
                    <p className="text-xs text-slate-500">{getServiceLabel(match.serviceType)} · {match.propertyCount} proprietà</p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${matchStatusLabels[match.status]?.color ?? "bg-slate-100 text-slate-700"}`}>
                    {matchStatusLabels[match.status]?.label ?? match.status}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Commissione: {match.commissionValue}{match.commissionType === "percent" ? "%" : "€"}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Esempio calcolo commissioni</h2>
          <p className="mt-1 text-sm text-slate-500">Su un ricavo lordo di €3.000 con 20% commissione co-host</p>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span className="text-slate-600">Commissione co-host</span>
              <span className="font-medium text-slate-900">€600,00</span>
            </div>
            <div className="flex justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span className="text-slate-600">Fee piattaforma (7,5%)</span>
              <span className="font-medium text-indigo-600">€{exampleFee.platformFee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between rounded-xl bg-emerald-50 px-4 py-3">
              <span className="text-emerald-700">Guadagno netto co-host</span>
              <span className="font-bold text-emerald-700">€{exampleFee.coHostEarnings.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
