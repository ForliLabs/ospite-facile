import { StatusBadge } from "@/components/ui";
import {
  bookings,
  complianceByProperty,
  formatCurrency,
  getPropertyName,
  type DocumentStatus,
  type FilingStatus,
} from "@/lib/data";

const filingVariants: Record<FilingStatus, "success" | "warning" | "info"> = {
  Inviato: "success",
  "Da inviare": "warning",
  Programmato: "info",
};

const documentVariants: Record<DocumentStatus, "success" | "warning" | "error"> = {
  Ricevuti: "success",
  "Da verificare": "warning",
  Mancanti: "error",
};

export default function CompliancePage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Compliance italiana</h1>
        <p className="mt-2 text-sm text-slate-500">
          CIN, Alloggiati Web, tassa di soggiorno, sicurezza e invii ISTAT monitorati in tempo reale.
        </p>
      </div>

      <section className="grid gap-6 lg:grid-cols-3">
        {complianceByProperty.map((item) => (
          <article key={item.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">{getPropertyName(item.propertyId)}</p>
            <h2 className="mt-2 text-lg font-semibold text-slate-900">Stato codice CIN</h2>
            <div className="mt-4 rounded-2xl bg-emerald-50 px-4 py-4 text-emerald-700">
              <StatusBadge label={item.cinStatus} variant={item.cinStatus === "Registrato" ? "success" : "warning"} dot />
              <p className="mt-2 text-sm">{item.cinCode}</p>
            </div>
            <div className="mt-4 rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-600">
              <p>Stato invio ISTAT</p>
              <div className="mt-2">
                <StatusBadge label={item.istatStatus} variant={item.istatStatus === "Inviato" ? "success" : "warning"} />
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Stato invii Alloggiati Web</h2>
          <div className="mt-4 space-y-3">
            {bookings.map((booking) => (
              <div
                key={booking.id}
                className="flex flex-col gap-2 rounded-2xl border border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-slate-900">{booking.guestName}</p>
                  <p className="text-sm text-slate-500">{getPropertyName(booking.propertyId)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                  <StatusBadge label={booking.alloggiatiStatus} variant={filingVariants[booking.alloggiatiStatus]} />
                  <StatusBadge label={`Documenti: ${booking.documents}`} variant={documentVariants[booking.documents]} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Tassa di soggiorno tracker</h2>
          <div className="mt-4 space-y-3">
            {complianceByProperty.map((item) => (
              <div key={item.id} className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                <p className="font-medium text-slate-900">{getPropertyName(item.propertyId)}</p>
                <p className="mt-2">Riscossa: {formatCurrency(item.tassaDiSoggiornoRiscossa)}</p>
                <p>Da versare: {formatCurrency(item.tassaDiSoggiornoDaVersare)}</p>
                <p>Scadenza: {item.tassaScadenza}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Checklist sicurezza</h2>
          <div className="mt-4 space-y-4">
            {complianceByProperty.map((item) => (
              <div key={`${item.id}-safety`} className="rounded-2xl border border-slate-100 p-4">
                <p className="font-medium text-slate-900">{getPropertyName(item.propertyId)}</p>
                <div className="mt-3 space-y-2 text-sm text-slate-600">
                  {item.safetyChecklist.map((check) => (
                    <div key={check.label} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                      <span>{check.label}</span>
                      <StatusBadge label={check.completed ? "OK" : "Verifica"} variant={check.completed ? "success" : "warning"} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-600 to-purple-600 p-6 text-white shadow-lg shadow-indigo-200">
          <h2 className="text-lg font-semibold">Stato operativo compliance</h2>
          <ul className="mt-4 space-y-3 text-sm text-indigo-50">
            <li>• Tutti i CIN risultano registrati e pronti per esposizione annunci.</li>
            <li>• 2 pratiche Alloggiati Web da inviare entro il prossimo arrivo.</li>
            <li>• 1 rilevatore CO da verificare nel Bilocale Stazione.</li>
            <li>• Report ISTAT mensile da completare per una proprietà.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
