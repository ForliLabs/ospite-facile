import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { BookingForm } from "@/components/booking-form";

export default async function NewBookingPage({
  searchParams,
}: {
  searchParams: Promise<{ propertyId?: string }>;
}) {
  const session = await requireAuth();
  const { propertyId } = await searchParams;

  const properties = await prisma.property.findMany({
    where: { userId: session.userId },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  const fixedProperty = propertyId
    ? properties.find((p) => p.id === propertyId)
    : undefined;

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: "Prenotazioni", href: "/dashboard/bookings" }, { label: "Nuova prenotazione" }]} />

      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Nuova prenotazione
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
          {fixedProperty
            ? `Aggiungi prenotazione per ${fixedProperty.name}`
            : "Registra una nuova prenotazione"}
        </h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Compila i dati per creare la prenotazione. Il sistema calcolerà automaticamente la tassa di soggiorno.
        </p>
      </section>

      <nav className="text-sm text-slate-500">
        <Link href="/dashboard/bookings" className="text-indigo-600 hover:text-indigo-800">
          ← Torna alle prenotazioni
        </Link>
      </nav>

      <section className="rounded-3xl border border-indigo-100 bg-white p-8 shadow-sm">
        <BookingForm
          mode="create"
          properties={properties}
          fixedPropertyId={fixedProperty?.id}
          returnTo={fixedProperty ? `/dashboard/properties/${fixedProperty.id}` : undefined}
        />
      </section>
    </div>
  );
}
