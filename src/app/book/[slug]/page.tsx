import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatCurrency, formatDate } from "@/lib/data";
import { prisma } from "@/lib/prisma";

function parseStringArray(value: string) {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function splitHouseRules(value: string) {
  return value
    .split(/[.\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

async function getBookingSite(slug: string) {
  return prisma.bookingSite.findUnique({
    where: { slug },
    include: {
      property: {
        include: {
          bookings: {
            orderBy: { startDate: "asc" },
          },
        },
      },
      directBookings: {
        orderBy: { checkIn: "asc" },
      },
    },
  });
}

function buildAvailability(bookingSite: Awaited<ReturnType<typeof getBookingSite>>) {
  if (!bookingSite) return [];

  const busyRanges = [
    ...bookingSite.property.bookings.map((booking) => ({ start: booking.startDate, end: booking.endDate })),
    ...bookingSite.directBookings
      .filter((booking) => booking.status !== "canceled")
      .map((booking) => ({ start: booking.checkIn, end: booking.checkOut })),
  ];

  const days = [] as { date: string; occupied: boolean }[];
  const today = new Date();

  for (let index = 0; index < 14; index += 1) {
    const date = new Date(today);
    date.setDate(today.getDate() + index);
    const value = date.toISOString().slice(0, 10);
    const occupied = busyRanges.some((range) => range.start <= value && range.end > value);
    days.push({ date: value, occupied });
  }

  return days;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const bookingSite = await getBookingSite(slug);

  if (!bookingSite) {
    return {
      title: "Prenotazione diretta",
      description: "Pagina di prenotazione non disponibile.",
    };
  }

  return {
    title: bookingSite.seoTitle || bookingSite.heroTitle || bookingSite.property.name,
    description: bookingSite.seoDescription || bookingSite.heroSubtitle || bookingSite.property.description,
    alternates: {
      canonical: `/book/${slug}`,
    },
  };
}

export default async function BookingSitePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bookingSite = await getBookingSite(slug);

  if (!bookingSite || !bookingSite.isPublished) {
    notFound();
  }

  const gallery = parseStringArray(bookingSite.galleryPhotos).length
    ? parseStringArray(bookingSite.galleryPhotos)
    : parseStringArray(bookingSite.property.photos);
  const amenities = parseStringArray(bookingSite.amenities);
  const rules = splitHouseRules(bookingSite.houseRules);
  const availability = buildAvailability(bookingSite);

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <section
        className="px-4 py-16 text-white sm:px-6 lg:px-8"
        style={{ background: `linear-gradient(135deg, ${bookingSite.primaryColor}, #0f172a)` }}
      >
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/80">Prenotazione diretta</p>
            <h1 className="mt-4 text-4xl font-bold sm:text-5xl">{bookingSite.heroTitle || bookingSite.property.name}</h1>
            <p className="mt-4 max-w-2xl text-base text-white/85 sm:text-lg">
              {bookingSite.heroSubtitle || bookingSite.property.description}
            </p>
            <div className="mt-8 flex flex-wrap gap-3 text-sm text-white/90">
              <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2">
                {bookingSite.property.city}, {bookingSite.property.province}
              </span>
              <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2">
                da {formatCurrency(bookingSite.property.nightlyRate)}/notte
              </span>
              <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2">
                soggiorno minimo {bookingSite.property.minNights} notti
              </span>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/15 bg-white/10 p-6 backdrop-blur">
            <p className="text-sm font-medium text-white/80">Hero gallery</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {gallery.slice(0, 4).map((item) => (
                <div key={item} className="rounded-2xl border border-white/10 bg-white/10 px-4 py-8 text-sm font-medium text-white">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
        <div className="space-y-8">
          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-slate-900">La proprietà</h2>
            <p className="mt-4 text-sm leading-7 text-slate-600">{bookingSite.property.description}</p>
          </section>

          <section className="grid gap-6 xl:grid-cols-2">
            <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Servizi inclusi</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {amenities.map((amenity) => (
                  <span key={amenity} className="rounded-full bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700">
                    {amenity}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Regole della casa</h2>
              <ul className="mt-4 space-y-3 text-sm text-slate-600">
                {rules.map((rule) => (
                  <li key={rule} className="rounded-2xl bg-slate-50 px-4 py-3">
                    {rule}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Disponibilità semplificata</h2>
                <p className="text-sm text-slate-500">Panoramica dei prossimi 14 giorni.</p>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-emerald-400" /> Disponibile</span>
                <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-rose-400" /> Occupato</span>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {availability.map((day) => (
                <div key={day.date} className={`rounded-2xl border p-4 ${day.occupied ? "border-rose-100 bg-rose-50" : "border-emerald-100 bg-emerald-50"}`}>
                  <p className="text-sm font-medium text-slate-900">{formatDate(day.date)}</p>
                  <p className={`mt-2 text-sm font-semibold ${day.occupied ? "text-rose-700" : "text-emerald-700"}`}>
                    {day.occupied ? "Non disponibile" : "Disponibile"}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-8">
          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-slate-900">Prenota direttamente</h2>
            <p className="mt-2 text-sm text-slate-500">
              Invia una richiesta senza OTA: risposta rapida e condizioni dedicate.
            </p>

            <form className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-sm font-medium text-slate-700">
                  <span>Check-in</span>
                  <input type="date" className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-300" />
                </label>
                <label className="space-y-2 text-sm font-medium text-slate-700">
                  <span>Check-out</span>
                  <input type="date" className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-300" />
                </label>
              </div>

              <label className="space-y-2 text-sm font-medium text-slate-700">
                <span>Numero ospiti</span>
                <input type="number" min={1} defaultValue={2} className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-300" />
              </label>

              <label className="space-y-2 text-sm font-medium text-slate-700">
                <span>Nome e cognome</span>
                <input type="text" placeholder="Mario Rossi" className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-300" />
              </label>

              <label className="space-y-2 text-sm font-medium text-slate-700">
                <span>Email</span>
                <input type="email" placeholder={bookingSite.contactEmail} className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-300" />
              </label>

              <label className="space-y-2 text-sm font-medium text-slate-700">
                <span>Telefono</span>
                <input type="tel" placeholder={bookingSite.contactPhone} className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-300" />
              </label>

              <button
                type="button"
                className="w-full rounded-2xl px-4 py-4 text-base font-semibold text-white"
                style={{ backgroundColor: bookingSite.primaryColor }}
              >
                Richiedi disponibilità
              </button>
            </form>
          </section>

          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">Prezzi</h2>
            <div className="mt-4 grid gap-3 text-sm text-slate-600">
              <div className="rounded-2xl bg-slate-50 px-4 py-4">
                <p className="text-slate-400">Tariffa notte</p>
                <p className="mt-1 text-lg font-semibold text-slate-900">{formatCurrency(bookingSite.property.nightlyRate)}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-4">
                <p className="text-slate-400">Weekend</p>
                <p className="mt-1 text-lg font-semibold text-slate-900">{formatCurrency(bookingSite.property.weekendRate)}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-4">
                <p className="text-slate-400">Pulizia finale</p>
                <p className="mt-1 text-lg font-semibold text-slate-900">{formatCurrency(bookingSite.property.cleaningFee)}</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
