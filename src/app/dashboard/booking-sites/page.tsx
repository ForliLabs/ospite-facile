import Link from "next/link";
import { prisma } from "@/lib/prisma";

const templateOptions = ["modern", "classic", "minimal"] as const;
const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://ospitefacile.it";

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function parseStringArray(value: string) {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export default async function BookingSitesPage() {
  const properties = await prisma.property.findMany({
    include: {
      bookingSite: {
        include: {
          directBookings: true,
        },
      },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Feature 10 · Direct booking website builder
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Siti prenotazione</h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Stato pubblicazione, template attivo, URL pubblico e impostazioni principali del sito diretto per ogni proprietà.
        </p>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        {properties.map((property) => {
          const site = property.bookingSite;
          const slug = site?.slug ?? slugify(property.name);
          const publicUrl = `${baseUrl}/book/${slug}`;
          const previewPhotos = parseStringArray(site?.galleryPhotos ?? property.photos).slice(0, 3);

          return (
            <article key={property.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm text-slate-500">{property.city}</p>
                  <h2 className="mt-2 text-xl font-semibold text-slate-900">{property.name}</h2>
                  <p className="mt-2 text-sm text-slate-500">{site?.heroSubtitle ?? property.description}</p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    site?.isPublished
                      ? "bg-emerald-50 text-emerald-700"
                      : site
                        ? "bg-amber-50 text-amber-700"
                        : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {site?.isPublished ? "Pubblicato" : site ? "Bozza" : "Da configurare"}
                </span>
              </div>

              <div className="mt-6 grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
                <div className="rounded-2xl border border-slate-100 p-4">
                  <p className="text-sm font-medium text-slate-900">Template selezionato</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {templateOptions.map((template) => {
                      const isActive = (site?.template ?? "modern") === template;
                      return (
                        <span
                          key={`${property.id}-${template}`}
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            isActive
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {template}
                        </span>
                      );
                    })}
                  </div>

                  <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                    <p className="font-medium text-slate-900">URL pubblico</p>
                    <p className="mt-2 break-all">{publicUrl}</p>
                  </div>

                  <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                    <p className="font-medium text-slate-900">Prenotazioni dirette</p>
                    <p className="mt-2">{site?.directBookings.length ?? 0} lead/pagamenti registrati</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-100 p-4">
                  <p className="text-sm font-medium text-slate-900">Preview impostazioni sito</p>
                  <div className="mt-4 rounded-2xl p-4 text-white" style={{ backgroundColor: site?.primaryColor ?? "#4f46e5" }}>
                    <p className="text-xs uppercase tracking-[0.2em] text-white/80">Hero</p>
                    <h3 className="mt-2 text-lg font-semibold">{site?.heroTitle ?? property.name}</h3>
                    <p className="mt-2 text-sm text-white/90">{site?.heroSubtitle ?? property.description}</p>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {previewPhotos.map((photo) => (
                      <div key={`${property.id}-${photo}`} className="rounded-2xl bg-slate-50 px-3 py-4 text-sm text-slate-600">
                        {photo}
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                    <p className="font-medium text-slate-900">Contatti & SEO</p>
                    <p className="mt-2">Email: {site?.contactEmail || "Da impostare"}</p>
                    <p>Telefono: {site?.contactPhone || "Da impostare"}</p>
                    <p className="mt-2">SEO title: {site?.seoTitle || "Eredita il nome della proprietà"}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={`/book/${slug}`}
                  className="inline-flex items-center justify-center rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  Apri sito pubblico
                </Link>
                <button className="rounded-2xl border border-indigo-100 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                  Configura template
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
