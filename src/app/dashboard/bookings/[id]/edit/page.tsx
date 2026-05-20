import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BookingForm } from "@/components/booking-form";
import { BookingPortalCard } from "./booking-portal-card";

export default async function EditBookingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAuth();
  const { id } = await params;

  const booking = await prisma.booking.findUnique({
    where: { id },
    include: { property: { select: { id: true, name: true, userId: true } } },
  });

  if (!booking || booking.property.userId !== session.userId) {
    notFound();
  }

  const properties = await prisma.property.findMany({
    where: { userId: session.userId },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Modifica prenotazione
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
          {booking.guestName} · {booking.property.name}
        </h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Aggiorna i dettagli della prenotazione. Le date verranno verificate per eventuali sovrapposizioni.
        </p>
      </section>

      <nav className="text-sm text-slate-500">
        <Link href="/dashboard/bookings" className="text-indigo-600 hover:text-indigo-800">
          ← Torna alle prenotazioni
        </Link>
      </nav>

      <section className="rounded-3xl border border-indigo-100 bg-white p-8 shadow-sm">
        <BookingForm
          mode="edit"
          bookingId={booking.id}
          properties={properties}
          initialData={{
            propertyId: booking.propertyId,
            guestName: booking.guestName,
            guestEmail: booking.guestEmail,
            guestPhone: booking.guestPhone,
            startDate: booking.startDate,
            endDate: booking.endDate,
            channel: booking.channel,
            guests: booking.guests,
            totalAmount: booking.totalAmount,
            notes: booking.notes,
          }}
        />
      </section>

      <BookingPortalCard
        bookingId={booking.id}
        guestName={booking.guestName}
        propertyName={booking.property.name}
      />
    </div>
  );
}
