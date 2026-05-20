import { prisma } from "@/lib/prisma";
import { validateGuestPortalToken } from "@/lib/data-service";

interface PortalPageProps {
  params: Promise<{ token: string }>;
}

function formatPortalDate(date: Date) {
  return date.toLocaleDateString("it-IT", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatPortalDateTime(date: Date) {
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getAccessCodeStatusLabel(status: string) {
  if (status === "active") return { label: "Attivo", className: "bg-emerald-100 text-emerald-700" };
  if (status === "pending") return { label: "In attivazione", className: "bg-amber-100 text-amber-700" };
  return { label: status, className: "bg-slate-100 text-slate-600" };
}

export default async function GuestPortalPage({ params }: PortalPageProps) {
  const { token } = await params;
  const portalToken = await validateGuestPortalToken(token).catch(() => null);

  if (!portalToken) {
    return (
      <section className="rounded-3xl border border-rose-100 bg-white p-10 text-center shadow-sm">
        <span className="text-5xl">🔒</span>
        <h2 className="mt-4 text-2xl font-semibold text-slate-800">Link non valido o scaduto</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">
          Questo accesso al portale ospite non è più disponibile. Chiedi al tuo host di inviarti un nuovo link per consultare istruzioni, documenti e dettagli del soggiorno.
        </p>
      </section>
    );
  }

  const booking = await prisma.booking.findFirst({
    where: { id: portalToken.bookingId },
    include: {
      property: {
        include: {
          bookingSite: true,
          user: true,
        },
      },
    },
  }).catch(() => null);

  if (!booking) {
    return (
      <section className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <span className="text-5xl">📋</span>
        <h2 className="mt-4 text-2xl font-semibold text-slate-800">Prenotazione non trovata</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">
          I dati della prenotazione non sono disponibili in questo momento. Contatta il tuo host per ricevere assistenza e un nuovo link al portale.
        </p>
      </section>
    );
  }

  const knowledgeBase = await prisma.propertyKnowledgeBase.findUnique({
    where: { propertyId: booking.propertyId },
  }).catch(() => null);

  const documents = await prisma.guestDocument.findMany({
    where: { bookingId: booking.id },
  }).catch(() => []);

  const accessCodes = await prisma.accessCode.findMany({
    where: {
      bookingId: booking.id,
      status: { in: ["active", "pending"] },
    },
    orderBy: { startAt: "asc" },
  }).catch(() => []);

  const checkInDate = new Date(booking.startDate);
  const checkOutDate = new Date(booking.endDate);
  const nights = Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
  const now = new Date();
  const isPreArrival = now < checkInDate;
  const isDuringStay = now >= checkInDate && now <= checkOutDate;
  const isPostStay = now > checkOutDate;
  const contactEmail = booking.property.bookingSite?.contactEmail || booking.property.user.email;
  const contactPhone = booking.property.bookingSite?.contactPhone || "";
  const whatsappPhone = contactPhone.replace(/\D/g, "");
  const phaseCards = [
    {
      title: "Prima dell'arrivo",
      active: isPreArrival,
      description: documents.length ? "Documenti già ricevuti o in verifica." : "Invia documenti e controlla le istruzioni per il check-in.",
    },
    {
      title: "Durante il soggiorno",
      active: isDuringStay,
      description: "Trova regole della casa, guida locale e contatti rapidi dell'host.",
    },
    {
      title: "Dopo il soggiorno",
      active: isPostStay,
      description: "Recupera riepilogo finale e lascia una recensione se il soggiorno è terminato.",
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white shadow-lg">
        <p className="text-sm font-medium text-indigo-100">
          {isPreArrival ? "Il tuo soggiorno si avvicina" : isDuringStay ? "Benvenuto nel tuo soggiorno" : "Grazie per aver soggiornato con noi"}
        </p>
        <h2 className="mt-2 text-2xl font-bold">{booking.property.name}</h2>
        <p className="mt-1 text-sm text-indigo-100">{booking.property.address}, {booking.property.city}</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-indigo-200">Check-in</p>
            <p className="font-semibold">{formatPortalDate(checkInDate)}</p>
            <p className="text-xs text-indigo-200">dalle {booking.checkInTime}</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-indigo-200">Check-out</p>
            <p className="font-semibold">{formatPortalDate(checkOutDate)}</p>
            <p className="text-xs text-indigo-200">entro le {booking.checkoutTime}</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-indigo-200">Soggiorno</p>
            <p className="font-semibold">{nights} notti · {booking.guests} ospiti</p>
            <p className="text-xs text-indigo-200">Canale: {booking.channel}</p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-800">🧭 Il tuo percorso</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {phaseCards.map((phase) => (
                <div key={phase.title} className={`rounded-2xl border p-4 ${phase.active ? "border-indigo-200 bg-indigo-50" : "border-slate-200 bg-slate-50"}`}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium text-slate-900">{phase.title}</p>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${phase.active ? "bg-indigo-100 text-indigo-700" : "bg-white text-slate-500"}`}>
                      {phase.active ? "Attivo" : "In attesa"}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{phase.description}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-800">📋 Dettagli prenotazione</h3>
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-slate-500">Ospite principale</p>
                <p className="mt-1 font-medium text-slate-900">{booking.guestName}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-slate-500">Numero ospiti</p>
                <p className="mt-1 font-medium text-slate-900">{booking.guests}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-slate-500">Documenti</p>
                <p className="mt-1 font-medium text-slate-900">{documents.length ? `${documents.length} caricati` : "Ancora da inviare"}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-slate-500">Totale soggiorno</p>
                <p className="mt-1 font-medium text-slate-900">{booking.totalAmount > 0 ? `€${booking.totalAmount.toFixed(2)}` : "Da confermare"}</p>
              </div>
            </div>
          </section>

          {(isPreArrival || isDuringStay) ? (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-800">🔑 Istruzioni check-in</h3>
              <div className="mt-4 rounded-2xl bg-indigo-50/70 p-4 text-sm text-slate-700">
                {knowledgeBase?.checkInInstructions ? (
                  <p className="whitespace-pre-wrap">{knowledgeBase.checkInInstructions}</p>
                ) : (
                  <p>L&apos;orario di check-in è dalle {booking.checkInTime}. Il tuo host ti invierà le istruzioni dettagliate prima dell&apos;arrivo.</p>
                )}
              </div>
            </section>
          ) : null}

          {(isPreArrival || isDuringStay) ? (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-slate-800">🔐 Accesso smart lock</h3>
                  <p className="mt-2 text-sm text-slate-500">
                    Qui trovi i codici di ingresso già attivati o in attivazione per il tuo soggiorno.
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {accessCodes.length ? (
                  accessCodes.map((accessCode) => {
                    const status = getAccessCodeStatusLabel(accessCode.status);
                    return (
                      <div key={accessCode.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="text-sm font-semibold text-slate-900">Codice ingresso</p>
                            <p className="mt-2 text-2xl font-bold tracking-[0.25em] text-slate-900">{accessCode.code}</p>
                            <p className="mt-2 text-xs text-slate-500">
                              Valido da {formatPortalDateTime(accessCode.startAt)} a {formatPortalDateTime(accessCode.endAt)}
                            </p>
                          </div>
                          <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}>
                            {status.label}
                          </span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-2xl border-2 border-dashed border-slate-200 p-6 text-sm text-slate-500">
                    Nessun codice è ancora disponibile. Se l&apos;host usa una serratura smart, il codice comparirà qui prima dell&apos;arrivo.
                  </div>
                )}
              </div>
            </section>
          ) : null}

          {isPreArrival ? (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-800">📄 Documenti ospiti</h3>
              <p className="mt-2 text-sm text-slate-500">Per legge italiana i documenti di tutti gli ospiti devono essere verificati entro 24 ore dal check-in.</p>
              <div className="mt-4">
                {documents.length ? (
                  <div className="space-y-2">
                    {documents.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                        <span className="text-sm text-slate-700">{doc.type === "passport" ? "🛂 Passaporto" : "🪪 Carta d'identità"}</span>
                        <span className={`text-xs font-medium ${doc.status === "verified" ? "text-emerald-600" : doc.status === "rejected" ? "text-rose-600" : "text-amber-600"}`}>
                          {doc.status === "verified" ? "✅ Verificato" : doc.status === "rejected" ? "❌ Rifiutato" : "⏳ In verifica"}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center">
                    <span className="text-3xl">📸</span>
                    <p className="mt-2 text-sm font-medium text-slate-700">Documenti non ancora caricati</p>
                    <p className="mt-1 text-xs text-slate-500">Contatta l&apos;host per ricevere le istruzioni di invio o assistenza sulla verifica.</p>
                  </div>
                )}
              </div>
            </section>
          ) : null}

          {(isPreArrival || isDuringStay) && knowledgeBase?.localRecommendations ? (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-800">🗺️ Guida locale</h3>
              <div className="mt-4 whitespace-pre-wrap text-sm text-slate-600">{knowledgeBase.localRecommendations}</div>
            </section>
          ) : null}

          {knowledgeBase?.houseRules ? (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-800">📌 Regole della casa</h3>
              <div className="mt-4 whitespace-pre-wrap text-sm text-slate-600">{knowledgeBase.houseRules}</div>
            </section>
          ) : null}

          {isPostStay ? (
            <section className="rounded-3xl border border-emerald-100 bg-emerald-50 p-6 text-center shadow-sm">
              <span className="text-4xl">🌟</span>
              <h3 className="mt-3 text-lg font-semibold text-emerald-800">Grazie per il tuo soggiorno!</h3>
              <p className="mt-2 text-sm text-emerald-600">Speriamo che ti sia trovato bene a {booking.property.city}. Se ti va, lascia una recensione sul canale con cui hai prenotato.</p>
            </section>
          ) : null}
        </div>

        <aside className="space-y-4">
          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-800">💬 Contatta il tuo host</h3>
            <p className="mt-2 text-sm text-slate-500">Per domande su arrivo, permanenza o supporto durante il soggiorno.</p>
            <div className="mt-4 space-y-3">
              {contactEmail ? (
                <a href={`mailto:${contactEmail}`} className="flex items-center justify-between rounded-2xl bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100">
                  <span>✉️ Email</span>
                  <span className="truncate pl-3 text-xs text-indigo-600">{contactEmail}</span>
                </a>
              ) : null}
              {contactPhone ? (
                <a href={`tel:${contactPhone}`} className="flex items-center justify-between rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 transition hover:bg-emerald-100">
                  <span>📞 Telefono</span>
                  <span className="pl-3 text-xs text-emerald-600">{contactPhone}</span>
                </a>
              ) : null}
              {whatsappPhone ? (
                <a href={`https://wa.me/${whatsappPhone}`} className="flex items-center justify-between rounded-2xl bg-teal-50 px-4 py-3 text-sm font-medium text-teal-700 transition hover:bg-teal-100">
                  <span>💬 WhatsApp</span>
                  <span className="pl-3 text-xs text-teal-600">Messaggio rapido</span>
                </a>
              ) : null}
              {!contactEmail && !contactPhone ? (
                <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-500">Il contatto diretto dell&apos;host non è disponibile in questo momento.</div>
              ) : null}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-800">✅ Cosa fare adesso</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {isPreArrival ? (
                <>
                  <li>Controlla orario e istruzioni di check-in.</li>
                  <li>Invia i documenti richiesti per tutti gli ospiti.</li>
                  <li>Salva i contatti dell&apos;host per arrivo e supporto.</li>
                </>
              ) : null}
              {isDuringStay ? (
                <>
                  <li>Consulta guida locale e regole della casa.</li>
                  <li>Usa il contatto host per necessità urgenti.</li>
                  <li>Verifica l&apos;orario di check-out prima della partenza.</li>
                </>
              ) : null}
              {isPostStay ? (
                <>
                  <li>Controlla di non aver lasciato oggetti personali.</li>
                  <li>Scrivi all&apos;host per eventuali necessità post-soggiorno.</li>
                  <li>Lascia una recensione sul canale di prenotazione.</li>
                </>
              ) : null}
            </ul>
          </section>
        </aside>
      </section>
    </div>
  );
}
