import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PropertyForm } from "@/components/property-form";

export default async function EditPropertyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAuth();
  const { id } = await params;

  const property = await prisma.property.findFirst({
    where: { id, userId: session.userId },
  });

  if (!property) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Modifica proprietà
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{property.name}</h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Aggiorna i dati della proprietà. Le modifiche saranno subito visibili nel portfolio.
        </p>
      </section>

      <nav className="text-sm text-slate-500">
        <Link href={`/dashboard/properties/${property.id}`} className="text-indigo-600 hover:text-indigo-800">
          ← Torna al dettaglio proprietà
        </Link>
      </nav>

      <section className="rounded-3xl border border-indigo-100 bg-white p-8 shadow-sm">
        <PropertyForm
          mode="edit"
          propertyId={property.id}
          initialData={{
            name: property.name,
            address: property.address,
            city: property.city,
            province: property.province,
            description: property.description,
            status: property.status,
            nightlyRate: property.nightlyRate,
            minNights: property.minNights,
            cleaningFee: property.cleaningFee,
          }}
        />
      </section>
    </div>
  );
}
