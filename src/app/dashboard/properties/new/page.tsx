import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { PropertyForm } from "@/components/property-form";

export default async function NewPropertyPage() {
  await requireAuth();

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: "Proprietà", href: "/dashboard/properties" }, { label: "Nuova proprietà" }]} />

      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Nuova proprietà
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Aggiungi una proprietà al portfolio</h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Compila i dati della proprietà per attivarla nel workflow operativo.
        </p>
      </section>

      <nav className="text-sm text-slate-500">
        <Link href="/dashboard/properties" className="text-indigo-600 hover:text-indigo-800">
          ← Torna al portfolio
        </Link>
      </nav>

      <section className="rounded-3xl border border-indigo-100 bg-white p-8 shadow-sm">
        <PropertyForm mode="create" />
      </section>
    </div>
  );
}
