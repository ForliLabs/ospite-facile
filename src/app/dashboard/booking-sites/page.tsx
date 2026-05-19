import { prisma } from "@/lib/prisma";
import {
  BookingSitesManager,
  type BookingSiteProperty,
  type TemplateValue,
} from "./booking-sites-manager";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://ospitefacile.it";

function parseStringArray(value: string) {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export default async function BookingSitesPage() {
  const properties = await prisma.property.findMany({
    include: {
      bookingSite: {
        include: {
          directBookings: {
            select: { id: true },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const initialProperties: BookingSiteProperty[] = properties.map((property) => ({
    id: property.id,
    name: property.name,
    city: property.city,
    description: property.description,
    photos: parseStringArray(property.photos),
    bookingSite: property.bookingSite
      ? {
          id: property.bookingSite.id,
          slug: property.bookingSite.slug,
          template: (property.bookingSite.template || "modern") as TemplateValue,
          isPublished: property.bookingSite.isPublished,
          heroTitle: property.bookingSite.heroTitle || property.name,
          heroSubtitle: property.bookingSite.heroSubtitle || property.description,
          primaryColor: property.bookingSite.primaryColor || "#4f46e5",
          contactEmail: property.bookingSite.contactEmail || "",
          contactPhone: property.bookingSite.contactPhone || "",
          seoTitle: property.bookingSite.seoTitle || property.name,
          seoDescription: property.bookingSite.seoDescription || property.description,
          galleryPhotos: parseStringArray(property.bookingSite.galleryPhotos),
          amenities: parseStringArray(property.bookingSite.amenities),
          houseRules: property.bookingSite.houseRules || "",
          directBookingsCount: property.bookingSite.directBookings.length,
        }
      : null,
  }));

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

      <BookingSitesManager initialProperties={initialProperties} baseUrl={baseUrl} />
    </div>
  );
}
