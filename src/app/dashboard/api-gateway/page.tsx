"use client";

import { useState, useEffect, useCallback } from "react";
import { DataTable, StatusBadge, TableSkeleton, type Column } from "@/components/ui";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import type { ApiPermission, WebhookEventType } from "@/lib/api-gateway";

const WEBHOOK_EVENT_DESCRIPTIONS: Record<WebhookEventType, string> = {
  "booking.created": "Nuova prenotazione creata",
  "booking.updated": "Prenotazione aggiornata",
  "booking.canceled": "Prenotazione cancellata",
  "guest.checked_in": "Ospite ha fatto check-in",
  "guest.checked_out": "Ospite ha fatto check-out",
  "property.updated": "Proprietà aggiornata",
  "cleaning.completed": "Pulizia completata",
  "review.received": "Nuova recensione ricevuta",
  "compliance.deadline": "Scadenza compliance in avvicinamento",
};

const ALL_PERMISSIONS: { value: ApiPermission; label: string }[] = [
  { value: "properties:read", label: "Proprietà (lettura)" },
  { value: "properties:write", label: "Proprietà (scrittura)" },
  { value: "bookings:read", label: "Prenotazioni (lettura)" },
  { value: "bookings:write", label: "Prenotazioni (scrittura)" },
  { value: "availability:read", label: "Disponibilità (lettura)" },
  { value: "pricing:read", label: "Prezzi (lettura)" },
  { value: "pricing:write", label: "Prezzi (scrittura)" },
  { value: "compliance:read", label: "Compliance (lettura)" },
  { value: "guests:read", label: "Ospiti (lettura)" },
  { value: "webhooks:manage", label: "Webhook (gestione)" },
];

interface ApiKeyDisplay {
  id: string;
  name: string;
  prefix: string;
  permissions: ApiPermission[];
  rateLimit: number;
  isActive: boolean;
  lastUsedAt?: string;
  createdAt: string;
}

interface WebhookDisplay {
  id: string;
  url: string;
  events: WebhookEventType[];
  isActive: boolean;
  failureCount: number;
  lastDeliveredAt?: string;
  secret: string;
}

type ApiKeyRow = Record<string, unknown> & {
  id: string;
  name: string;
  prefix: string;
  permissionsCount: number;
  permissionsSummary: string;
  rateLimit: number;
  statusLabel: string;
  isActive: boolean;
  lastUsedLabel: string;
  createdAtLabel: string;
};

const keyColumns: Column<ApiKeyRow>[] = [
  {
    key: "name",
    header: "Nome",
    sortable: true,
    render: (row) => (
      <div>
        <p className="font-medium text-slate-900">{row.name}</p>
        <p className="text-xs font-mono text-slate-500">{row.prefix}...</p>
      </div>
    ),
  },
  {
    key: "permissionsCount",
    header: "Permessi",
    sortable: true,
    render: (row) => (
      <div>
        <p className="font-medium text-slate-900">{row.permissionsCount}</p>
        <p className="text-xs text-slate-500">{row.permissionsSummary}</p>
      </div>
    ),
  },
  { key: "rateLimit", header: "Rate limit", sortable: true },
  {
    key: "statusLabel",
    header: "Stato",
    sortable: true,
    render: (row) => <StatusBadge label={row.statusLabel} variant={row.isActive ? "success" : "error"} dot={row.isActive} />,
  },
  { key: "lastUsedLabel", header: "Ultimo uso", sortable: true },
  { key: "createdAtLabel", header: "Creata il", sortable: true },
];

export default function ApiGatewayPage() {
  const [keys, setKeys] = useState<ApiKeyDisplay[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewKey, setShowNewKey] = useState(false);
  const [showNewWebhook, setShowNewWebhook] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyPerms, setNewKeyPerms] = useState<ApiPermission[]>([]);
  const [newWebhookUrl, setNewWebhookUrl] = useState("");
  const [newWebhookEvents, setNewWebhookEvents] = useState<WebhookEventType[]>([]);
  const [newKeyValue, setNewKeyValue] = useState<string | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState<{ id: string; name: string } | null>(null);
  const [confirmDeleteWebhook, setConfirmDeleteWebhook] = useState<{ id: string; url: string } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const { pushToast } = useToast();

  const fetchData = useCallback(async () => {
    try {
      const [keysRes, webhooksRes] = await Promise.all([
        fetch("/api/v1/keys"),
        fetch("/api/v1/webhooks"),
      ]);
      if (keysRes.ok) setKeys(await keysRes.json());
      if (webhooksRes.ok) setWebhooks(await webhooksRes.json());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchData();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchData]);

  const createKey = async () => {
    if (!newKeyName) return;
    try {
      const res = await fetch("/api/v1/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newKeyName, permissions: newKeyPerms }),
      });
      if (res.ok) {
        const key = await res.json();
        setNewKeyValue(key.key);
        setNewKeyName("");
        setNewKeyPerms([]);
        setShowNewKey(false);
        pushToast({ title: "API key creata", description: "Copia la chiave prima di chiudere il banner.", variant: "success" });
        fetchData();
      } else {
        pushToast({ title: "Creazione fallita", description: "Impossibile creare la API key.", variant: "error" });
      }
    } catch {
      pushToast({ title: "Errore di connessione", variant: "error" });
    }
  };

  const revokeKey = async (keyId: string) => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/v1/keys", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyId }),
      });
      if (res.ok) {
        pushToast({ title: "API key revocata", description: "La chiave non è più utilizzabile.", variant: "success" });
      } else {
        pushToast({ title: "Revoca fallita", variant: "error" });
      }
    } catch {
      pushToast({ title: "Errore di connessione", variant: "error" });
    } finally {
      setActionLoading(false);
      setConfirmRevoke(null);
      fetchData();
    }
  };

  const createWebhook = async () => {
    if (!newWebhookUrl || !newWebhookEvents.length) return;
    try {
      const res = await fetch("/api/v1/webhooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: newWebhookUrl, events: newWebhookEvents }),
      });
      if (res.ok) {
        pushToast({ title: "Webhook creato", description: "L'endpoint riceverà gli eventi selezionati.", variant: "success" });
      } else {
        pushToast({ title: "Creazione fallita", variant: "error" });
      }
    } catch {
      pushToast({ title: "Errore di connessione", variant: "error" });
    }
    setNewWebhookUrl("");
    setNewWebhookEvents([]);
    setShowNewWebhook(false);
    fetchData();
  };

  const removeWebhook = async (webhookId: string) => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/v1/webhooks", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webhookId }),
      });
      if (res.ok) {
        pushToast({ title: "Webhook eliminato", variant: "success" });
      } else {
        pushToast({ title: "Eliminazione fallita", variant: "error" });
      }
    } catch {
      pushToast({ title: "Errore di connessione", variant: "error" });
    } finally {
      setActionLoading(false);
      setConfirmDeleteWebhook(null);
      fetchData();
    }
  };

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <div className="h-8 w-1/3 animate-pulse rounded bg-gray-200" />
        <TableSkeleton rows={6} cols={5} />
      </div>
    );
  }

  const keyRows: ApiKeyRow[] = keys.map((key) => ({
    id: key.id,
    name: key.name,
    prefix: key.prefix,
    permissionsCount: key.permissions.length,
    permissionsSummary: key.permissions.join(", "),
    rateLimit: key.rateLimit,
    statusLabel: key.isActive ? "Attiva" : "Revocata",
    isActive: key.isActive,
    lastUsedLabel: key.lastUsedAt ? new Date(key.lastUsedAt).toLocaleDateString("it-IT") : "—",
    createdAtLabel: new Date(key.createdAt).toLocaleDateString("it-IT"),
  }));

  return (
    <div className="p-6 space-y-8">
      <Breadcrumbs items={[{ label: "Integrazioni", href: "/dashboard/integrations" }, { label: "API Gateway" }]} />

      <ConfirmDialog
        open={!!confirmRevoke}
        onClose={() => setConfirmRevoke(null)}
        onConfirm={() => confirmRevoke && revokeKey(confirmRevoke.id)}
        title="Revoca API key"
        description={`La chiave "${confirmRevoke?.name ?? ""}" verrà disattivata immediatamente. Le integrazioni che la utilizzano smetteranno di funzionare.`}
        confirmLabel="Revoca chiave"
        variant="danger"
        loading={actionLoading}
      />

      <ConfirmDialog
        open={!!confirmDeleteWebhook}
        onClose={() => setConfirmDeleteWebhook(null)}
        onConfirm={() => confirmDeleteWebhook && removeWebhook(confirmDeleteWebhook.id)}
        title="Elimina webhook"
        description={`L'endpoint "${confirmDeleteWebhook?.url ?? ""}" non riceverà più notifiche. Questa azione è irreversibile.`}
        confirmLabel="Elimina webhook"
        variant="danger"
        loading={actionLoading}
      />

      <div>
        <h1 className="text-2xl font-bold text-gray-900">🔑 API Gateway</h1>
        <p className="text-gray-600 mt-1">
          Gestisci API keys, webhook e documentazione OpenAPI
        </p>
        <a
          href="/api/v1/openapi"
          target="_blank"
          className="text-sm text-indigo-600 hover:text-indigo-800 mt-1 inline-block"
        >
          📄 Documentazione OpenAPI →
        </a>
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">API Keys</h2>
          <button
            onClick={() => setShowNewKey(!showNewKey)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
          >
            + Nuova API Key
          </button>
        </div>

        {newKeyValue && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
            <p className="text-sm font-medium text-yellow-800 mb-1">⚠️ Copia la chiave — non verrà mostrata di nuovo</p>
            <code className="block bg-yellow-100 p-2 rounded text-xs font-mono break-all">{newKeyValue}</code>
            <button
              onClick={() => setNewKeyValue(null)}
              className="mt-2 text-xs text-yellow-700 hover:text-yellow-900"
            >
              Ho copiato, chiudi
            </button>
          </div>
        )}

        {showNewKey && (
          <div className="bg-white rounded-lg border p-4 mb-4 shadow-sm">
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                <input
                  type="text"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="Es. Integrazione Zapier"
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Permessi</label>
                <div className="grid grid-cols-2 gap-2">
                  {ALL_PERMISSIONS.map((permission) => (
                    <label key={permission.value} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={newKeyPerms.includes(permission.value)}
                        onChange={(e) => {
                          if (e.target.checked) setNewKeyPerms((prev) => [...prev, permission.value]);
                          else setNewKeyPerms((prev) => prev.filter((value) => value !== permission.value));
                        }}
                        className="rounded"
                      />
                      {permission.label}
                    </label>
                  ))}
                </div>
              </div>
              <button
                onClick={createKey}
                className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700"
              >
                Crea API Key
              </button>
            </div>
          </div>
        )}

        {keys.length === 0 ? (
          <p className="text-gray-500 text-sm">Nessuna API key creata</p>
        ) : (
          <div className="space-y-4">
            <DataTable<ApiKeyRow>
              columns={keyColumns}
              data={keyRows}
              rowKey={(row) => row.id}
              searchable
              searchPlaceholder="Cerca API keys..."
            />
            <div className="space-y-2 rounded-2xl border border-slate-100 bg-white p-4">
              <p className="text-sm font-medium text-slate-900">Azioni rapide</p>
              {keys.filter((key) => key.isActive).map((key) => (
                <div key={key.id} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{key.name}</p>
                    <p className="text-xs text-slate-500 font-mono">{key.prefix}...</p>
                  </div>
                  <button
                    onClick={() => setConfirmRevoke({ id: key.id, name: key.name })}
                    className="text-xs font-medium text-red-600 hover:text-red-800"
                  >
                    Revoca
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Webhook</h2>
          <button
            onClick={() => setShowNewWebhook(!showNewWebhook)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
          >
            + Nuovo Webhook
          </button>
        </div>

        {showNewWebhook && (
          <div className="bg-white rounded-lg border p-4 mb-4 shadow-sm">
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">URL Endpoint</label>
                <input
                  type="url"
                  value={newWebhookUrl}
                  onChange={(e) => setNewWebhookUrl(e.target.value)}
                  placeholder="https://tuo-server.com/webhook"
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Eventi</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {(Object.entries(WEBHOOK_EVENT_DESCRIPTIONS) as [WebhookEventType, string][]).map(([event, desc]) => (
                    <label key={event} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={newWebhookEvents.includes(event)}
                        onChange={(e) => {
                          if (e.target.checked) setNewWebhookEvents((prev) => [...prev, event]);
                          else setNewWebhookEvents((prev) => prev.filter((value) => value !== event));
                        }}
                        className="rounded"
                      />
                      {desc}
                    </label>
                  ))}
                </div>
              </div>
              <button
                onClick={createWebhook}
                className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700"
              >
                Crea Webhook
              </button>
            </div>
          </div>
        )}

        {webhooks.length === 0 ? (
          <p className="text-gray-500 text-sm">Nessun webhook configurato</p>
        ) : (
          <div className="space-y-2">
            {webhooks.map((wh) => (
              <div key={wh.id} className="bg-white rounded-lg border p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-sm">{wh.url}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {wh.events.length} eventi • Errori: {wh.failureCount}
                      {wh.lastDeliveredAt && ` • Ultimo invio: ${new Date(wh.lastDeliveredAt).toLocaleString("it-IT")}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge label={wh.isActive ? "Attivo" : "Disattivato"} variant={wh.isActive ? "success" : "error"} dot={wh.isActive} />
                    <button
                      onClick={() => setConfirmDeleteWebhook({ id: wh.id, url: wh.url })}
                      className="text-xs text-red-600 hover:text-red-800"
                    >
                      Elimina
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
