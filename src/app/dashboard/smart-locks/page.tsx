"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable, FormField, StatusBadge, TableSkeleton, type Column } from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import type {
  AccessCode,
  AccessEvent,
  LockAlert,
  LockProvider,
  SmartLock,
} from "@/lib/smart-locks";

const LOCK_PROVIDER_INFO: Record<LockProvider, { name: string; icon: string; country: string }> = {
  nuki: { name: "Nuki", icon: "🔐", country: "EU/Italia" },
  yale: { name: "Yale", icon: "🔒", country: "Globale" },
  august: { name: "August", icon: "🔓", country: "USA/EU" },
  ttlock: { name: "TTLock", icon: "🗝️", country: "Globale" },
  generic: { name: "Generico", icon: "🔑", country: "-" },
};

const LOCK_STATUS_LABELS: Record<string, string> = {
  locked: "Bloccata",
  unlocked: "Sbloccata",
  jammed: "Inceppata",
  offline: "Offline",
  unknown: "Sconosciuto",
};

const LOCK_STATUS_VARIANTS: Record<string, "success" | "warning" | "error" | "neutral"> = {
  locked: "success",
  unlocked: "warning",
  jammed: "error",
  offline: "neutral",
  unknown: "neutral",
};

const CODE_STATUS_VARIANTS: Record<string, "success" | "warning" | "error" | "neutral"> = {
  active: "success",
  pending: "warning",
  revoked: "error",
  expired: "neutral",
};

const CODE_STATUS_LABELS: Record<string, string> = {
  active: "Attivo",
  pending: "In attivazione",
  revoked: "Revocato",
  expired: "Scaduto",
};

interface LockData {
  locks: SmartLock[];
  stats: {
    totalLocks: number;
    onlineLocks: number;
    activeCodes: number;
    unacknowledgedAlerts: number;
  };
}

interface PropertyOption {
  id: string;
  name: string;
  city: string;
}

interface BookingOption {
  id: string;
  propertyId: string;
  guestName: string;
  startDate: string;
  endDate: string;
  checkInTime: string;
  checkoutTime: string;
  property?: {
    id: string;
    name: string;
    city: string;
  };
}

type AccessRow = Record<string, unknown> & {
  id: string;
  eventLabel: string;
  lockLabel: string;
  timestampLabel: string;
  details: string;
};

const accessColumns: Column<AccessRow>[] = [
  { key: "eventLabel", header: "Evento", sortable: true },
  { key: "lockLabel", header: "Serratura", sortable: true },
  { key: "timestampLabel", header: "Data/Ora", sortable: true },
  { key: "details", header: "Dettagli", sortable: true },
];

function getEventLabel(eventType: AccessEvent["eventType"]) {
  if (eventType === "lock") return "🔒 lock";
  if (eventType === "unlock") return "🔓 unlock";
  if (eventType === "code_used") return "🔑 code_used";
  if (eventType === "code_failed") return "❌ code_failed";
  if (eventType === "manual_override") return "🧑‍🔧 manual_override";
  if (eventType === "battery_low") return "🔋 battery_low";
  return `⚡ ${eventType}`;
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("it-IT");
}

function getBookingWindow(booking: BookingOption | undefined) {
  if (!booking) return "Date soggiorno non disponibili";
  return `${booking.startDate} ${booking.checkInTime} → ${booking.endDate} ${booking.checkoutTime}`;
}

export default function SmartLocksPage() {
  const [data, setData] = useState<LockData | null>(null);
  const [events, setEvents] = useState<AccessEvent[]>([]);
  const [codes, setCodes] = useState<AccessCode[]>([]);
  const [alerts, setAlerts] = useState<LockAlert[]>([]);
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [bookings, setBookings] = useState<BookingOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddLock, setShowAddLock] = useState(false);
  const [showCreateCode, setShowCreateCode] = useState(false);
  const [confirmLockAction, setConfirmLockAction] = useState<{
    lockId: string;
    lockName: string;
    action: string;
    label: string;
  } | null>(null);
  const [loadingActions, setLoadingActions] = useState<Set<string>>(new Set());
  const { pushToast } = useToast();
  const [newLock, setNewLock] = useState({
    propertyId: "",
    provider: "nuki" as LockProvider,
    externalId: "",
    name: "",
    location: "main_door",
  });
  const [newCode, setNewCode] = useState({
    bookingId: "",
    lockId: "",
  });

  const fetchData = useCallback(async () => {
    try {
      const [locksRes, eventsRes, alertsRes, codesRes, propertiesRes, bookingsRes] = await Promise.all([
        fetch("/api/smart-locks"),
        fetch("/api/smart-locks?action=events"),
        fetch("/api/smart-locks?action=alerts"),
        fetch("/api/smart-locks?action=codes"),
        fetch("/api/properties"),
        fetch("/api/bookings"),
      ]);

      setData(await locksRes.json());
      setEvents(await eventsRes.json());
      setAlerts(await alertsRes.json());
      setCodes(await codesRes.json());
      setProperties(await propertiesRes.json());
      setBookings(await bookingsRes.json());
    } catch {
      pushToast({ title: "Impossibile aggiornare i dati smart-lock", variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchData();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchData]);

  const selectedBooking = useMemo(
    () => bookings.find((booking) => booking.id === newCode.bookingId),
    [bookings, newCode.bookingId]
  );

  const availableLocks = useMemo(() => {
    if (!selectedBooking) {
      return data?.locks ?? [];
    }

    return (data?.locks ?? []).filter((lock) => lock.propertyId === selectedBooking.propertyId);
  }, [data?.locks, selectedBooking]);

  useEffect(() => {
    if (!selectedBooking || availableLocks.find((lock) => lock.id === newCode.lockId)) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setNewCode((current) => ({
        ...current,
        lockId: availableLocks[0]?.id ?? "",
      }));
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [availableLocks, newCode.lockId, selectedBooking]);

  const propertyOptions = properties.map((property) => ({
    value: property.id,
    label: `${property.name} · ${property.city}`,
  }));

  const bookingOptions = bookings.map((booking) => ({
    value: booking.id,
    label: `${booking.guestName} · ${booking.property?.name ?? booking.propertyId}`,
  }));

  const accessRows: AccessRow[] = events.slice(0, 20).map((event) => {
    const lock = data?.locks.find((item) => item.id === event.lockId);
    return {
      id: event.id,
      eventLabel: getEventLabel(event.eventType),
      lockLabel: lock?.name ?? `${event.lockId.slice(0, 12)}...`,
      timestampLabel: new Date(event.timestamp).toLocaleString("it-IT"),
      details: event.details ?? "—",
    };
  });

  const codeCards = codes.map((code) => {
    const lock = data?.locks.find((item) => item.id === code.lockId);
    const booking = bookings.find((item) => item.id === code.bookingId);
    return {
      code,
      lockLabel: lock?.name ?? booking?.property?.name ?? `Lock ${code.lockId.slice(0, 8)}`,
      bookingLabel: booking
        ? `${booking.guestName} · ${booking.property?.name ?? booking.propertyId}`
        : code.guestName,
      validity: `${formatDateTime(code.validFrom)} → ${formatDateTime(code.validUntil)}`,
    };
  });

  async function handleAction(action: string, params: Record<string, unknown> = {}) {
    const actionKey = `${action}:${String(params.lockId ?? params.alertId ?? params.codeId ?? "")}`;
    setLoadingActions((prev) => new Set(prev).add(actionKey));

    try {
      const response = await fetch("/api/smart-locks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...params }),
      });

      if (response.ok) {
        const actionLabels: Record<string, string> = {
          lock: "Serratura bloccata",
          unlock: "Serratura sbloccata",
          add_lock: "Serratura aggiunta",
          acknowledge_alert: "Avviso confermato",
          activate_code: "Codice attivato",
          deactivate_code: "Codice revocato",
        };
        pushToast({ title: actionLabels[action] ?? "Operazione completata", variant: "success" });
      } else {
        const data = await response.json().catch(() => ({}));
        pushToast({
          title: "Operazione fallita",
          description: typeof data.error === "string" ? data.error : "Riprova tra qualche istante.",
          variant: "error",
        });
      }
    } catch {
      pushToast({ title: "Errore di connessione", variant: "error" });
    } finally {
      setLoadingActions((prev) => {
        const next = new Set(prev);
        next.delete(actionKey);
        return next;
      });
      setConfirmLockAction(null);
      await fetchData();
    }
  }

  async function addLock() {
    if (!newLock.propertyId || !newLock.name || !newLock.externalId) {
      pushToast({
        title: "Completa i dati della serratura",
        description: "Servono proprietà, nome e ID del provider.",
        variant: "error",
      });
      return;
    }

    await handleAction("add_lock", newLock);
    setShowAddLock(false);
    setNewLock({ propertyId: "", provider: "nuki", externalId: "", name: "", location: "main_door" });
  }

  async function createGuestCode() {
    if (!selectedBooking) {
      pushToast({ title: "Seleziona una prenotazione", variant: "error" });
      return;
    }

    if (!newCode.lockId) {
      pushToast({
        title: "Seleziona una serratura",
        description: "Serve almeno una serratura associata alla proprietà della prenotazione.",
        variant: "error",
      });
      return;
    }

    const actionKey = `generate_code:${newCode.lockId}`;
    setLoadingActions((prev) => new Set(prev).add(actionKey));

    try {
      const generateResponse = await fetch("/api/smart-locks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_code",
          lockId: newCode.lockId,
          bookingId: selectedBooking.id,
          guestName: selectedBooking.guestName,
          checkIn: `${selectedBooking.startDate}T${selectedBooking.checkInTime}:00`,
          checkOut: `${selectedBooking.endDate}T${selectedBooking.checkoutTime}:00`,
        }),
      });
      const generatedCode = await generateResponse.json();

      if (!generateResponse.ok) {
        pushToast({
          title: "Codice non generato",
          description: generatedCode.error || "Riprova tra qualche istante.",
          variant: "error",
        });
        return;
      }

      const activateResponse = await fetch("/api/smart-locks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "activate_code", codeId: generatedCode.id }),
      });

      if (activateResponse.ok) {
        pushToast({
          title: "Codice attivo e pronto da condividere",
          description: `PIN ${generatedCode.code} creato per ${selectedBooking.guestName}.`,
          variant: "success",
        });
      } else {
        pushToast({
          title: "Codice creato in bozza",
          description: `PIN ${generatedCode.code} pronto ma ancora da attivare.`,
          variant: "info",
        });
      }

      setShowCreateCode(false);
      setNewCode({ bookingId: "", lockId: "" });
      await fetchData();
    } catch {
      pushToast({ title: "Errore di connessione", variant: "error" });
    } finally {
      setLoadingActions((prev) => {
        const next = new Set(prev);
        next.delete(actionKey);
        return next;
      });
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 p-6">
        <div className="h-8 w-1/3 animate-pulse rounded bg-gray-200" />
        <TableSkeleton rows={6} cols={4} />
      </div>
    );
  }

  const stats = data?.stats;

  return (
    <div className="space-y-8 p-6">
      <Breadcrumbs items={[{ label: "Integrazioni", href: "/dashboard/integrations" }, { label: "Smart Lock" }]} />

      <ConfirmDialog
        open={!!confirmLockAction}
        onClose={() => setConfirmLockAction(null)}
        onConfirm={() =>
          confirmLockAction &&
          handleAction(confirmLockAction.action, { lockId: confirmLockAction.lockId })
        }
        title={`${confirmLockAction?.label ?? "Conferma"} \"${confirmLockAction?.lockName ?? ""}\"`}
        description={
          confirmLockAction?.action === "unlock"
            ? "Vuoi davvero sbloccare questa serratura? L'accesso fisico sarà immediatamente consentito."
            : "Vuoi davvero bloccare questa serratura? L'accesso fisico verrà impedito."
        }
        confirmLabel={confirmLockAction?.label ? `${confirmLockAction.label} serratura` : "Conferma"}
        variant="warning"
        loading={
          confirmLockAction
            ? loadingActions.has(`${confirmLockAction.action}:${confirmLockAction.lockId}`)
            : false
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">🔐 Smart Lock</h1>
          <p className="mt-1 text-gray-600">
            Gestione serrature intelligenti, codici accesso ospiti e controllo operativo dei punti di ingresso.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setShowCreateCode((value) => !value)}
            className="rounded-2xl border border-indigo-100 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {showCreateCode ? "Chiudi generatore codici" : "+ Genera codice ospite"}
          </button>
          <button
            onClick={() => setShowAddLock((value) => !value)}
            className="rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            {showAddLock ? "Chiudi configurazione" : "+ Aggiungi serratura"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-2xl border bg-white p-4">
          <p className="text-sm text-gray-500">Serrature totali</p>
          <p className="text-2xl font-bold">{stats?.totalLocks ?? 0}</p>
        </div>
        <div className="rounded-2xl border bg-white p-4">
          <p className="text-sm text-gray-500">Online</p>
          <p className="text-2xl font-bold text-green-600">{stats?.onlineLocks ?? 0}</p>
        </div>
        <div className="rounded-2xl border bg-white p-4">
          <p className="text-sm text-gray-500">Codici attivi</p>
          <p className="text-2xl font-bold text-blue-600">{stats?.activeCodes ?? 0}</p>
        </div>
        <div className="rounded-2xl border bg-white p-4">
          <p className="text-sm text-gray-500">Avvisi</p>
          <p className="text-2xl font-bold text-orange-600">{stats?.unacknowledgedAlerts ?? 0}</p>
        </div>
      </div>

      {showAddLock ? (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Nuova serratura</h2>
              <p className="text-sm text-slate-500">Collega la serratura a una proprietà così potrai usarla nei codici ospite.</p>
            </div>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <FormField
              label="Proprietà"
              type="select"
              value={newLock.propertyId}
              onChange={(event) => setNewLock((current) => ({ ...current, propertyId: event.target.value }))}
              options={[{ value: "", label: properties.length ? "Seleziona proprietà" : "Nessuna proprietà disponibile" }, ...propertyOptions]}
            />
            <FormField
              label="Provider"
              type="select"
              value={newLock.provider}
              onChange={(event) => setNewLock((current) => ({ ...current, provider: event.target.value as LockProvider }))}
              options={Object.entries(LOCK_PROVIDER_INFO).map(([key, info]) => ({
                value: key,
                label: `${info.icon} ${info.name} (${info.country})`,
              }))}
            />
            <FormField
              label="Nome serratura"
              value={newLock.name}
              onChange={(event) => setNewLock((current) => ({ ...current, name: event.target.value }))}
              placeholder="Es. Porta principale"
            />
            <FormField
              label="ID provider"
              value={newLock.externalId}
              onChange={(event) => setNewLock((current) => ({ ...current, externalId: event.target.value }))}
              placeholder="ID dalla API del provider"
            />
            <FormField
              label="Posizione"
              type="select"
              value={newLock.location}
              onChange={(event) => setNewLock((current) => ({ ...current, location: event.target.value }))}
              options={[
                { value: "main_door", label: "Porta principale" },
                { value: "apartment", label: "Appartamento" },
                { value: "building_entrance", label: "Ingresso palazzo" },
                { value: "garage", label: "Garage" },
              ]}
            />
          </div>
          <div className="mt-4 flex gap-2">
            <button onClick={() => void addLock()} className="rounded-2xl bg-green-600 px-4 py-3 text-sm font-semibold text-white hover:bg-green-700">
              Salva serratura
            </button>
            <button onClick={() => setShowAddLock(false)} className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Annulla
            </button>
          </div>
        </section>
      ) : null}

      {showCreateCode ? (
        <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Genera codice ospite</h2>
            <p className="mt-1 text-sm text-slate-500">Seleziona una prenotazione e una serratura compatibile: il PIN viene creato e attivato subito quando possibile.</p>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_320px]">
            <FormField
              label="Prenotazione"
              type="select"
              value={newCode.bookingId}
              onChange={(event) => setNewCode({ bookingId: event.target.value, lockId: "" })}
              options={[{ value: "", label: bookings.length ? "Seleziona prenotazione" : "Nessuna prenotazione disponibile" }, ...bookingOptions]}
            />
            <FormField
              label="Serratura"
              type="select"
              value={newCode.lockId}
              onChange={(event) => setNewCode((current) => ({ ...current, lockId: event.target.value }))}
              options={[
                { value: "", label: availableLocks.length ? "Seleziona serratura" : "Nessuna serratura per questa proprietà" },
                ...availableLocks.map((lock) => ({
                  value: lock.id,
                  label: `${lock.name} · ${LOCK_PROVIDER_INFO[lock.provider]?.name ?? lock.provider}`,
                })),
              ]}
            />
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600">
              <p className="font-medium text-slate-900">Finestra validità</p>
              <p className="mt-2">{getBookingWindow(selectedBooking)}</p>
              <p className="mt-2 text-xs text-slate-500">Il sistema anticipa l&apos;attivazione di 1 ora e mantiene il codice 2 ore dopo il checkout.</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => void createGuestCode()}
              disabled={loadingActions.has(`generate_code:${newCode.lockId}`)}
              className="rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loadingActions.has(`generate_code:${newCode.lockId}`) ? "Creazione codice…" : "Genera e attiva PIN"}
            </button>
            <button onClick={() => setShowCreateCode(false)} className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Annulla
            </button>
          </div>
        </section>
      ) : null}

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Serrature</h2>
            <p className="text-sm text-slate-500">Ogni serratura può essere usata per lock/unlock manuale e per i codici temporanei legati alle prenotazioni.</p>
          </div>
        </div>
        {!data?.locks.length ? (
          <div className="rounded-3xl border-2 border-dashed bg-gray-50 py-12 text-center">
            <span className="text-4xl">🔑</span>
            <p className="mt-2 text-gray-500">Nessuna serratura configurata</p>
            <p className="mt-1 text-sm text-gray-400">Aggiungi una serratura smart per gestire l&apos;accesso degli ospiti</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.locks.map((lock) => (
              <div key={lock.id} className="rounded-2xl border bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{LOCK_PROVIDER_INFO[lock.provider]?.icon ?? "🔒"}</span>
                    <div>
                      <h3 className="font-medium text-sm">{lock.name}</h3>
                      <p className="text-xs text-gray-500">
                        {properties.find((property) => property.id === lock.propertyId)?.name ?? "Proprietà non trovata"}
                      </p>
                    </div>
                  </div>
                  <StatusBadge label={LOCK_STATUS_LABELS[lock.status]} variant={LOCK_STATUS_VARIANTS[lock.status]} dot />
                </div>

                <div className="mb-3 space-y-2 text-xs text-gray-500">
                  <div className="flex justify-between">
                    <span>Batteria</span>
                    <span className={lock.batteryLevel <= 20 ? "font-medium text-red-600" : ""}>{lock.batteryLevel}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-gray-200">
                    <div
                      className={`h-1.5 rounded-full ${
                        lock.batteryLevel > 50 ? "bg-green-500" : lock.batteryLevel > 20 ? "bg-yellow-500" : "bg-red-500"
                      }`}
                      style={{ width: `${lock.batteryLevel}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Online</span>
                    <StatusBadge label={lock.isOnline ? "Online" : "Offline"} variant={lock.isOnline ? "success" : "error"} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Ultima attività</span>
                    <span>{lock.lastActivityAt ? formatDateTime(lock.lastActivityAt) : "—"}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const action = lock.status === "locked" ? "unlock" : "lock";
                      if (action === "unlock") {
                        setConfirmLockAction({ lockId: lock.id, lockName: lock.name, action, label: "Sblocca" });
                      } else {
                        void handleAction(action, { lockId: lock.id });
                      }
                    }}
                    className={`flex-1 rounded px-3 py-2 text-xs font-medium ${
                      lock.status === "locked"
                        ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-200"
                        : "bg-green-100 text-green-700 hover:bg-green-200"
                    }`}
                  >
                    {lock.status === "locked" ? "🔓 Sblocca" : "🔒 Blocca"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">🔑 Codici accesso ospiti</h2>
            <p className="text-sm text-slate-500">Genera, attiva e revoca PIN temporanei già agganciati alle prenotazioni.</p>
          </div>
          <p className="text-sm text-slate-500">{codes.length} codici totali</p>
        </div>

        {codeCards.length ? (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {codeCards.map(({ code, lockLabel, bookingLabel, validity }) => (
              <div key={code.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{bookingLabel}</p>
                    <p className="mt-1 text-xs text-slate-500">{lockLabel}</p>
                    <p className="mt-3 text-2xl font-bold tracking-[0.3em] text-slate-900">{code.code}</p>
                    <p className="mt-2 text-xs text-slate-500">{validity}</p>
                  </div>
                  <StatusBadge
                    label={CODE_STATUS_LABELS[code.status] ?? code.status}
                    variant={CODE_STATUS_VARIANTS[code.status] ?? "neutral"}
                  />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {code.status === "pending" ? (
                    <button
                      type="button"
                      onClick={() => void handleAction("activate_code", { codeId: code.id })}
                      disabled={loadingActions.has(`activate_code:${code.id}`)}
                      className="rounded-2xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {loadingActions.has(`activate_code:${code.id}`) ? "Attivazione…" : "Attiva codice"}
                    </button>
                  ) : null}
                  {code.status === "active" ? (
                    <button
                      type="button"
                      onClick={() => void handleAction("deactivate_code", { codeId: code.id })}
                      disabled={loadingActions.has(`deactivate_code:${code.id}`)}
                      className="rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {loadingActions.has(`deactivate_code:${code.id}`) ? "Revoca…" : "Revoca codice"}
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
            Nessun PIN generato. Crea il primo codice da una prenotazione per consegnare un accesso self-service agli ospiti.
          </div>
        )}
      </section>

      {alerts.length > 0 ? (
        <section>
          <h2 className="mb-4 text-lg font-semibold">⚠️ Avvisi</h2>
          <div className="space-y-2">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`flex items-center justify-between rounded-2xl border-l-4 bg-white p-3 ${
                  alert.severity === "critical"
                    ? "border-l-red-500"
                    : alert.severity === "warning"
                      ? "border-l-yellow-500"
                      : "border-l-blue-500"
                }`}
              >
                <div>
                  <p className="text-sm font-medium">{alert.message}</p>
                  <p className="text-xs text-gray-500">{new Date(alert.createdAt).toLocaleString("it-IT")}</p>
                </div>
                {!alert.acknowledged ? (
                  <button
                    onClick={() => void handleAction("acknowledge_alert", { alertId: alert.id })}
                    className="text-xs text-gray-500 hover:text-gray-700"
                  >
                    ✓ Conferma
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">📋 Log accessi</h2>
        <DataTable<AccessRow>
          columns={accessColumns}
          data={accessRows}
          rowKey={(row) => row.id}
          searchable
          searchPlaceholder="Cerca eventi accesso..."
          emptyMessage="Nessun evento registrato."
        />
      </section>
    </div>
  );
}
