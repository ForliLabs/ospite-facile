import { prisma } from "@/lib/prisma";
import { validateGuestPortalToken } from "@/lib/data-service";

interface PortalPageProps {
  params: Promise<{ token: string }>;
}

export default async function GuestPortalPage({ params }: PortalPageProps) {
  const { token } = await params;

  // Validate token
  const portalToken = await validateGuestPortalToken(token).catch(() => null);

  if (!portalToken) {
    return (
      <div className="py-16 text-center">
        <span className="text-5xl">🔒</span>
        <h2 className="mt-4 text-xl font-semibold text-slate-800">Link non valido o scaduto</h2>
        <p className="mt-2 text-sm text-slate-500">
          Questo link di accesso al portale ospite non è più valido.
          Contatta il tuo host per ricevere un nuovo link.
        </p>
      </div>
    );
  }

  // Get booking details
  const booking = await prisma.booking.findFirst({
    where: { id: portalToken.bookingId },
    include: { property: true },
  }).catch(() => null);

  if (!booking) {
    return (
      <div className="py-16 text-center">
        <span className="text-5xl">📋</span>
        <h2 className="mt-4 text-xl font-semibold text-slate-800">Prenotazione non trovata</h2>
        <p className="mt-2 text-sm text-slate-500">I dati della prenotazione non sono disponibili.</p>
      </div>
    );
  }

  // Get property knowledge base for local recommendations
  const knowledgeBase = await prisma.propertyKnowledgeBase.findUnique({
    where: { propertyId: booking.propertyId },
  }).catch(() => null);

  // Get guest documents status
  const documents = await prisma.guestDocument.findMany({
    where: { bookingId: booking.id },
  }).catch(() => []);

  const checkInDate = new Date(booking.startDate);
  const checkOutDate = new Date(booking.endDate);
  const nights = Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
  const isPreArrival = new Date() < checkInDate;
  const isDuringStay = new Date() >= checkInDate && new Date() <= checkOutDate;
  const isPostStay = new Date() > checkOutDate;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white shadow-lg">
        <p className="text-sm font-medium text-indigo-100">
          {isPreArrival ? "Il tuo soggiorno si avvicina!" : isDuringStay ? "Benvenuto!" : "Grazie per il soggiorno!"}
        </p>
        <h2 className="mt-2 text-2xl font-bold">{booking.property.name}</h2>
        <p className="mt-1 text-sm text-indigo-100">{booking.property.address}, {booking.property.city}</p>
        <div className="mt-4 flex gap-6 text-sm">
          <div>
            <p className="text-indigo-200">Check-in</p>
            <p className="font-semibold">{checkInDate.toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" })}</p>
            <p className="text-xs text-indigo-200">{booking.checkInTime}</p>
          </div>
          <div>
            <p className="text-indigo-200">Check-out</p>
            <p className="font-semibold">{checkOutDate.toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" })}</p>
            <p className="text-xs text-indigo-200">{booking.checkoutTime}</p>
          </div>
          <div>
            <p className="text-indigo-200">Notti</p>
            <p className="font-semibold">{nights}</p>
          </div>
        </div>
      </section>

      {/* Booking Details */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h3 className="text-lg font-semibold text-slate-800">📋 Dettagli prenotazione</h3>
        <div className="mt-4 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Ospite</span>
            <span className="font-medium text-slate-800">{booking.guestName}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Canale</span>
            <span className="font-medium text-slate-800">{booking.channel}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Numero ospiti</span>
            <span className="font-medium text-slate-800">{booking.guests}</span>
          </div>
          {booking.totalAmount > 0 && (
            <div className="flex justify-between text-sm border-t border-slate-100 pt-3">
              <span className="text-slate-500">Totale</span>
              <span className="font-bold text-slate-800">€{booking.totalAmount.toFixed(2)}</span>
            </div>
          )}
        </div>
      </section>

      {/* Check-in Instructions (pre-arrival and during stay) */}
      {(isPreArrival || isDuringStay) && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-lg font-semibold text-slate-800">🔑 Istruzioni check-in</h3>
          <div className="mt-4 text-sm text-slate-600 space-y-2">
            {knowledgeBase?.checkInInstructions ? (
              <p className="whitespace-pre-wrap">{knowledgeBase.checkInInstructions}</p>
            ) : (
              <p>L&apos;orario di check-in è dalle {booking.checkInTime}. Il proprietario ti fornirà le istruzioni dettagliate.</p>
            )}
          </div>
        </section>
      )}

      {/* Document Upload */}
      {isPreArrival && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-lg font-semibold text-slate-800">📄 Documenti</h3>
          <p className="mt-2 text-sm text-slate-500">
            Per legge italiana, i documenti d&apos;identità di tutti gli ospiti sono richiesti entro 24 ore dal check-in.
          </p>
          <div className="mt-4">
            {documents.length > 0 ? (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
                    <span className="text-sm text-slate-700">{doc.type === "passport" ? "🛂 Passaporto" : "🪪 Carta d'identità"}</span>
                    <span className={`text-xs font-medium ${doc.status === "verified" ? "text-emerald-600" : doc.status === "rejected" ? "text-rose-600" : "text-amber-600"}`}>
                      {doc.status === "verified" ? "✅ Verificato" : doc.status === "rejected" ? "❌ Rifiutato" : "⏳ In verifica"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border-2 border-dashed border-slate-200 p-8 text-center">
                <span className="text-3xl">📸</span>
                <p className="mt-2 text-sm font-medium text-slate-700">Carica i tuoi documenti</p>
                <p className="mt-1 text-xs text-slate-400">Foto del passaporto o carta d&apos;identità</p>
                <p className="mt-3 text-xs text-slate-400 italic">
                  Funzione di upload disponibile tramite il proprietario
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Local Guide */}
      {(isPreArrival || isDuringStay) && knowledgeBase?.localRecommendations && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-lg font-semibold text-slate-800">🗺️ Guida locale</h3>
          <div className="mt-4 text-sm text-slate-600 whitespace-pre-wrap">
            {knowledgeBase.localRecommendations}
          </div>
        </section>
      )}

      {/* House Rules */}
      {knowledgeBase?.houseRules && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-lg font-semibold text-slate-800">📌 Regole della casa</h3>
          <div className="mt-4 text-sm text-slate-600 whitespace-pre-wrap">
            {knowledgeBase.houseRules}
          </div>
        </section>
      )}

      {/* Contact Host */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h3 className="text-lg font-semibold text-slate-800">💬 Contatta il proprietario</h3>
        <p className="mt-2 text-sm text-slate-500">
          Hai domande? Non esitare a contattare il tuo host.
        </p>
        <div className="mt-4 flex gap-3">
          {booking.guestEmail && (
            <a
              href={`mailto:${booking.guestEmail}`}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
            >
              ✉️ Email
            </a>
          )}
          {booking.guestPhone && (
            <a
              href={`tel:${booking.guestPhone}`}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
            >
              📞 Telefono
            </a>
          )}
        </div>
      </section>

      {/* Post-Stay: Thank You */}
      {isPostStay && (
        <section className="rounded-2xl border border-emerald-100 bg-emerald-50 p-6 text-center">
          <span className="text-4xl">🌟</span>
          <h3 className="mt-3 text-lg font-semibold text-emerald-800">Grazie per il tuo soggiorno!</h3>
          <p className="mt-2 text-sm text-emerald-600">
            Speriamo che ti sia trovato bene a {booking.property.city}. Ti saremmo grati se lasciassi una recensione.
          </p>
        </section>
      )}
    </div>
  );
}
