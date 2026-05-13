import { formatDate } from "@/lib/data";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_TEMPLATES,
  getChannelLabel,
  getScheduledMessages,
  getTriggerLabel,
  interpolateTemplate,
  type CommunicationChannel,
  type CommunicationTrigger,
  type TemplateVariables,
} from "@/lib/communication";
import { LazyCommunicationsWorkbench } from "./communications-workbench-lazy";

const triggerOrder: CommunicationTrigger[] = [
  "booking_confirmed",
  "pre_arrival_48h",
  "check_in_day",
  "mid_stay",
  "checkout_reminder",
  "review_request",
];

const previewVariables: TemplateVariables = {
  guestName: "Giulia",
  propertyName: "Appartamento Centro Storico",
  propertyAddress: "Via delle Torri 18, Forlì",
  checkInDate: "15 maggio",
  checkOutDate: "18 maggio",
  checkInTime: "15:00",
  checkOutTime: "10:00",
  totalAmount: "€312",
  numGuests: 2,
  hostName: "Marco",
  wifiPassword: "OspiteFacile-WiFi",
  accessCode: "4820#",
  emergencyContact: "+39 347 555 0100",
};

function formatDateTime(value: Date | null) {
  if (!value) {
    return "Invio programmato";
  }

  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

export default async function CommunicationsPage() {
  const session = await requireAuth();
  const [logs, upcomingBookings, templates] = await Promise.all([
    prisma.communicationLog.findMany({
      where: {
        booking: {
          property: { userId: session.userId },
        },
      },
      include: {
        booking: {
          include: { property: true },
        },
      },
      orderBy: [{ sentAt: "desc" }, { createdAt: "desc" }],
      take: 8,
    }),
    prisma.booking.findMany({
      where: {
        property: { userId: session.userId },
        endDate: {
          gte: new Date().toISOString().slice(0, 10),
        },
      },
      include: { property: true },
      orderBy: { startDate: "asc" },
      take: 6,
    }),
    prisma.communicationTemplate.findMany({
      where: { isActive: true },
      orderBy: [{ trigger: "asc" }, { language: "asc" }],
    }),
  ]);

  const templateSource = templates.length
    ? templates.map((template) => ({
        trigger: template.trigger as CommunicationTrigger,
        language: template.language as "it" | "en" | "de" | "fr",
        subject: template.subject,
        body: template.body,
      }))
    : DEFAULT_TEMPLATES;

  const groupedTemplates = triggerOrder.map((trigger) => ({
    trigger,
    templates: templateSource.filter((template) => template.trigger === trigger),
  }));

  const bookingOptions = upcomingBookings.map((booking) => ({
    id: booking.id,
    guestName: booking.guestName,
    propertyName: booking.property.name,
    startDate: booking.startDate,
    endDate: booking.endDate,
    checkInTime: booking.checkInTime,
    checkOutTime: booking.checkoutTime,
  }));

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Feature 5 · Guest communication pipeline
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Comunicazioni ospiti</h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Template organizzati per trigger, anteprima multi-lingua, cronologia recente e adesso anche invio manuale assistito dallo stesso workflow.
        </p>
      </section>

      <LazyCommunicationsWorkbench bookings={bookingOptions} />

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Programmazione automatica messaggi</h2>
          <div className="mt-4 space-y-4">
            {upcomingBookings.length ? (
              upcomingBookings.map((booking) => {
                const schedule = getScheduledMessages(booking.startDate, booking.endDate);

                return (
                  <article key={booking.id} className="rounded-2xl border border-slate-100 p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="font-medium text-slate-900">{booking.guestName}</p>
                        <p className="text-sm text-slate-500">{booking.property.name}</p>
                      </div>
                      <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                        {formatDate(booking.startDate)} → {formatDate(booking.endDate)}
                      </span>
                    </div>

                    <div className="mt-4 space-y-2 text-sm text-slate-600">
                      {schedule.length ? (
                        schedule.map((item) => (
                          <div
                            key={`${booking.id}-${item.trigger}`}
                            className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-3"
                          >
                            <span>{getTriggerLabel(item.trigger)}</span>
                            <span className="font-medium text-slate-900">
                              {formatDateTime(item.scheduledAt)}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="rounded-xl bg-slate-50 px-3 py-3 text-slate-500">
                          Nessun invio programmato per questo soggiorno.
                        </div>
                      )}
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">
                Nessuna prenotazione imminente da orchestrare.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Log comunicazioni recenti</h2>
          <div className="mt-4 space-y-3">
            {logs.length ? (
              logs.map((log) => (
                <article key={log.id} className="rounded-2xl border border-slate-100 p-4 text-sm text-slate-600">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-slate-900">{log.booking.guestName}</p>
                      <p className="text-slate-500">{log.booking.property.name}</p>
                    </div>
                    <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
                      {getChannelLabel(log.channel as CommunicationChannel)}
                    </span>
                  </div>
                  <p className="mt-3 text-slate-700">{log.note || log.subject || log.body}</p>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                    <span>{log.status}</span>
                    <span>{formatDateTime(log.sentAt)}</span>
                  </div>
                </article>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">
                Nessun log disponibile: i messaggi inviati appariranno qui in ordine cronologico.
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Template per trigger</h2>
            <p className="text-sm text-slate-500">
              Libreria base pronta per email, WhatsApp e in-app, con focus su italiano e lingue ospite.
            </p>
          </div>
          <p className="text-sm text-slate-500">Canale predefinito: {getChannelLabel("email")}</p>
        </div>

        <div className="mt-6 space-y-6">
          {groupedTemplates.map((group) => (
            <article key={group.trigger} className="rounded-2xl border border-slate-100 p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{getTriggerLabel(group.trigger)}</h3>
                  <p className="text-sm text-slate-500">
                    {group.templates.length} varianti disponibili per il trigger automatico.
                  </p>
                </div>
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  {group.trigger.replaceAll("_", " ")}
                </span>
              </div>

              <div className="mt-4 grid gap-4 xl:grid-cols-2">
                {group.templates.map((template) => (
                  <div key={`${group.trigger}-${template.language}`} className="rounded-2xl bg-slate-50 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-slate-900 uppercase">{template.language}</p>
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                        {getChannelLabel("email")}
                      </span>
                    </div>
                    <p className="mt-3 text-sm font-medium text-slate-900">{template.subject}</p>
                    <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">
                      {interpolateTemplate(template.body, previewVariables)}
                    </p>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
