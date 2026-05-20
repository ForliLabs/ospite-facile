"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { DataTable, FormField, StatusBadge, type Column } from "@/components/ui";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui-states";
import { useToast } from "@/components/ui/toast";
import {
  generateShoppingList,
  getCategoryLabel,
  getLevelLabel,
  type SupplyCategory,
  type SupplyLevel,
} from "@/lib/inventory-manager";
import { AlertTriangle, Boxes, ShoppingCart } from "lucide-react";

interface PropertyOption {
  id: string;
  name: string;
  city: string;
}

interface SupplyLogApi {
  id: string;
  action: string;
  quantity: number;
  cost: number;
  reportedBy: string;
  notes: string;
  createdAt: string;
}

interface InventoryItemApi {
  id: string;
  propertyId: string;
  name: string;
  category: SupplyCategory;
  unit: string;
  currentLevel: SupplyLevel;
  reorderThreshold: number;
  costPerUnit: number;
  preferredSupplier: string;
  notes: string;
  logs: SupplyLogApi[];
}

interface InventoryResponse {
  properties: PropertyOption[];
  items: InventoryItemApi[];
}

type InventoryRow = Record<string, unknown> & {
  id: string;
  name: string;
  propertyName: string;
  categoryLabel: string;
  currentLevel: SupplyLevel;
  currentLevelLabel: string;
  unit: string;
  reorderThreshold: number;
  costPerUnit: number;
  costPerUnitLabel: string;
};

type ShoppingRow = Record<string, unknown> & {
  id: string;
  itemName: string;
  propertyName: string;
  categoryLabel: string;
  currentLevel: SupplyLevel;
  currentLevelLabel: string;
  estimatedCost: number;
  estimatedCostLabel: string;
  preferredSupplier: string;
};

type ItemActionState = {
  level: SupplyLevel;
  quantity: string;
  cost: string;
  notes: string;
};

const categoryOptions = [
  { value: "linens", label: "Biancheria" },
  { value: "toiletries", label: "Articoli bagno" },
  { value: "cleaning", label: "Pulizia" },
  { value: "kitchen", label: "Cucina" },
  { value: "general", label: "Generale" },
] as const;

const levelVariants: Record<SupplyLevel, "success" | "warning" | "error"> = {
  ok: "success",
  low: "warning",
  out: "error",
};

const inventoryColumns: Column<InventoryRow>[] = [
  { key: "name", header: "Articolo", sortable: true },
  { key: "propertyName", header: "Proprietà", sortable: true },
  { key: "categoryLabel", header: "Categoria", sortable: true },
  { key: "unit", header: "Unità", sortable: true },
  { key: "reorderThreshold", header: "Soglia", sortable: true },
  {
    key: "costPerUnit",
    header: "Costo / unità",
    sortable: true,
    render: (row) => row.costPerUnitLabel,
  },
  {
    key: "currentLevelLabel",
    header: "Disponibilità",
    sortable: true,
    render: (row) => <StatusBadge label={row.currentLevelLabel} variant={levelVariants[row.currentLevel]} dot />,
  },
];

const shoppingColumns: Column<ShoppingRow>[] = [
  { key: "itemName", header: "Articolo", sortable: true },
  { key: "propertyName", header: "Proprietà", sortable: true },
  { key: "categoryLabel", header: "Categoria", sortable: true },
  {
    key: "currentLevelLabel",
    header: "Livello",
    sortable: true,
    render: (row) => <StatusBadge label={row.currentLevelLabel} variant={levelVariants[row.currentLevel]} dot />,
  },
  {
    key: "estimatedCost",
    header: "Riordino stimato",
    sortable: true,
    render: (row) => row.estimatedCostLabel,
  },
  { key: "preferredSupplier", header: "Fornitore", sortable: true },
];

function formatEuro(value: number) {
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(value);
}

export default function InventoryPage() {
  const [data, setData] = useState<InventoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterPropertyId, setFilterPropertyId] = useState("");
  const [submitting, setSubmitting] = useState<"create" | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [itemForm, setItemForm] = useState({
    propertyId: "",
    name: "",
    category: "general" as SupplyCategory,
    unit: "pz",
    costPerUnit: "",
    reorderThreshold: "5",
    preferredSupplier: "",
    notes: "",
  });
  const [itemActions, setItemActions] = useState<Record<string, ItemActionState>>({});
  const { pushToast } = useToast();

  const loadData = useCallback(async (propertyId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const search = propertyId ? `?propertyId=${encodeURIComponent(propertyId)}` : "";
      const response = await fetch(`/api/inventory${search}`, { cache: "no-store" });
      const payload = (await response.json()) as InventoryResponse | { error?: string };
      if (!response.ok || !("items" in payload)) {
        throw new Error("error" in payload ? payload.error : "Impossibile caricare le scorte.");
      }

      setData(payload);
      setItemForm((prev) => ({ ...prev, propertyId: prev.propertyId || payload.properties[0]?.id || "" }));
      setItemActions(
        Object.fromEntries(
          payload.items.map((item) => [
            item.id,
            {
              level: item.currentLevel,
              quantity: String(item.reorderThreshold),
              cost: item.costPerUnit && item.reorderThreshold ? String(Math.round(item.costPerUnit * item.reorderThreshold * 100) / 100) : "",
              notes: "",
            },
          ])
        )
      );
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Errore inatteso.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(filterPropertyId || undefined);
  }, [filterPropertyId, loadData]);

  const propertyMap = useMemo(
    () => new Map((data?.properties ?? []).map((property) => [property.id, property.name])),
    [data?.properties]
  );
  const totalItems = data?.items.length ?? 0;
  const lowItems = useMemo(() => (data?.items ?? []).filter((item) => item.currentLevel === "low"), [data?.items]);
  const outItems = useMemo(() => (data?.items ?? []).filter((item) => item.currentLevel === "out"), [data?.items]);
  const shoppingRows = useMemo<ShoppingRow[]>(
    () =>
      generateShoppingList(
        (data?.items ?? []).map((item) => ({
          propertyId: item.propertyId,
          propertyName: propertyMap.get(item.propertyId) ?? item.propertyId,
          name: item.name,
          category: item.category,
          currentLevel: item.currentLevel,
          unit: item.unit,
          costPerUnit: item.costPerUnit,
          reorderThreshold: item.reorderThreshold,
          preferredSupplier: item.preferredSupplier,
        }))
      ).map((item, index) => ({
        id: `${item.propertyId}-${item.itemName}-${index}`,
        itemName: item.itemName,
        propertyName: item.propertyName,
        categoryLabel: getCategoryLabel(item.category),
        currentLevel: item.currentLevel,
        currentLevelLabel: getLevelLabel(item.currentLevel),
        estimatedCost: item.estimatedCost,
        estimatedCostLabel: formatEuro(item.estimatedCost),
        preferredSupplier: item.preferredSupplier || "Da definire",
      })),
    [data?.items, propertyMap]
  );
  const inventoryRows = useMemo<InventoryRow[]>(
    () =>
      (data?.items ?? []).map((item) => ({
        id: item.id,
        name: item.name,
        propertyName: propertyMap.get(item.propertyId) ?? item.propertyId,
        categoryLabel: getCategoryLabel(item.category),
        currentLevel: item.currentLevel,
        currentLevelLabel: getLevelLabel(item.currentLevel),
        unit: item.unit,
        reorderThreshold: item.reorderThreshold,
        costPerUnit: item.costPerUnit,
        costPerUnitLabel: `${formatEuro(item.costPerUnit)}/${item.unit}`,
      })),
    [data?.items, propertyMap]
  );
  const estimatedRestock = shoppingRows.reduce((sum, item) => sum + item.estimatedCost, 0);

  async function createItem() {
    if (!itemForm.propertyId || !itemForm.name.trim()) {
      pushToast({ title: "Articolo incompleto", description: "Seleziona una proprietà e inserisci il nome dell'articolo.", variant: "error" });
      return;
    }

    setSubmitting("create");
    try {
      const response = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_item",
          ...itemForm,
          costPerUnit: Number(itemForm.costPerUnit) || 0,
          reorderThreshold: Number(itemForm.reorderThreshold) || 1,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Impossibile creare l'articolo.");
      }

      pushToast({ title: "Articolo creato", variant: "success" });
      setItemForm((prev) => ({ ...prev, name: "", costPerUnit: "", reorderThreshold: "5", preferredSupplier: "", notes: "" }));
      await loadData(filterPropertyId || undefined);
    } catch (submitError) {
      pushToast({
        title: "Creazione non riuscita",
        description: submitError instanceof Error ? submitError.message : "Riprova più tardi.",
        variant: "error",
      });
    } finally {
      setSubmitting(null);
    }
  }

  async function updateLevel(itemId: string) {
    const state = itemActions[itemId];
    if (!state) return;

    setBusyItemId(itemId);
    try {
      const response = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_level",
          itemId,
          level: state.level,
          notes: state.notes,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Impossibile aggiornare il livello.");
      }

      pushToast({ title: "Livello aggiornato", variant: "success" });
      await loadData(filterPropertyId || undefined);
    } catch (submitError) {
      pushToast({
        title: "Aggiornamento non riuscito",
        description: submitError instanceof Error ? submitError.message : "Riprova più tardi.",
        variant: "error",
      });
    } finally {
      setBusyItemId(null);
    }
  }

  async function restockItem(itemId: string) {
    const state = itemActions[itemId];
    if (!state) return;

    setBusyItemId(itemId);
    try {
      const response = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "restock",
          itemId,
          quantity: Number(state.quantity) || 0,
          cost: Number(state.cost) || 0,
          notes: state.notes,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Impossibile registrare il riordino.");
      }

      pushToast({ title: "Riordino registrato", variant: "success" });
      await loadData(filterPropertyId || undefined);
    } catch (submitError) {
      pushToast({
        title: "Riordino non registrato",
        description: submitError instanceof Error ? submitError.message : "Riprova più tardi.",
        variant: "error",
      });
    } finally {
      setBusyItemId(null);
    }
  }

  if (loading) {
    return <LoadingState message="Carico inventario, shopping list e log scorte…" />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void loadData(filterPropertyId || undefined)} />;
  }

  if (!data?.properties.length) {
    return (
      <EmptyState
        icon="🏠"
        title="Aggiungi prima una proprietà"
        description="Le scorte diventano operative quando hai almeno una proprietà da gestire."
        actionHref="/dashboard/properties/new"
        actionLabel="Crea proprietà"
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Gestione Scorte</h1>
          <p className="mt-2 text-sm text-slate-500">
            Inventario reale per proprietà, riordini tracciati e lista della spesa sempre allineata ai livelli stock.
          </p>
        </div>
        <div className="w-full max-w-xs">
          <FormField
            label="Filtro proprietà"
            type="select"
            value={filterPropertyId}
            onChange={(event) => setFilterPropertyId(event.target.value)}
            options={[{ value: "", label: "Tutte le proprietà" }, ...data.properties.map((property) => ({ value: property.id, label: property.name }))]}
          />
        </div>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard icon={<Boxes className="h-5 w-5 text-indigo-600" />} label="Articoli monitorati" value={String(totalItems)} helper="catalogo stock attivo" />
        <MetricCard icon={<AlertTriangle className="h-5 w-5 text-amber-600" />} label="In esaurimento" value={String(lowItems.length + outItems.length)} helper={`${outItems.length} esauriti, ${lowItems.length} bassi`} />
        <MetricCard icon={<ShoppingCart className="h-5 w-5 text-emerald-600" />} label="Budget riordino" value={formatEuro(estimatedRestock)} helper="stima shopping list corrente" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="rounded-3xl border border-red-100 bg-red-50 p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-red-900">Lista della spesa operativa</h2>
              <p className="mt-1 text-sm text-red-700">Gli articoli low/out vengono aggregati automaticamente per il prossimo acquisto.</p>
            </div>
            <StatusBadge label={`${shoppingRows.length} righe`} variant={shoppingRows.length ? "warning" : "success"} />
          </div>
          <div className="mt-4">
            <DataTable<ShoppingRow>
              columns={shoppingColumns}
              data={shoppingRows}
              rowKey={(row) => row.id}
              searchable
              searchPlaceholder="Cerca item da riordinare…"
              emptyMessage="Nessun articolo da riordinare."
            />
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Nuovo articolo inventario</h2>
          <div className="mt-4 grid gap-4">
            <FormField
              label="Proprietà"
              type="select"
              value={itemForm.propertyId}
              onChange={(event) => setItemForm((prev) => ({ ...prev, propertyId: event.target.value }))}
              options={data.properties.map((property) => ({ value: property.id, label: property.name }))}
            />
            <FormField label="Nome articolo" value={itemForm.name} onChange={(event) => setItemForm((prev) => ({ ...prev, name: event.target.value }))} required />
            <FormField
              label="Categoria"
              type="select"
              value={itemForm.category}
              onChange={(event) => setItemForm((prev) => ({ ...prev, category: event.target.value as SupplyCategory }))}
              options={categoryOptions.map((option) => ({ value: option.value, label: option.label }))}
            />
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Unità" value={itemForm.unit} onChange={(event) => setItemForm((prev) => ({ ...prev, unit: event.target.value }))} />
              <FormField label="Soglia riordino" type="number" value={itemForm.reorderThreshold} onChange={(event) => setItemForm((prev) => ({ ...prev, reorderThreshold: event.target.value }))} />
            </div>
            <FormField label="Costo unitario (€)" type="number" value={itemForm.costPerUnit} onChange={(event) => setItemForm((prev) => ({ ...prev, costPerUnit: event.target.value }))} />
            <FormField label="Fornitore preferito" value={itemForm.preferredSupplier} onChange={(event) => setItemForm((prev) => ({ ...prev, preferredSupplier: event.target.value }))} />
            <FormField label="Note" type="textarea" rows={3} value={itemForm.notes} onChange={(event) => setItemForm((prev) => ({ ...prev, notes: event.target.value }))} />
          </div>
          <button
            type="button"
            onClick={() => void createItem()}
            disabled={submitting === "create"}
            className="mt-4 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting === "create" ? "Creo articolo…" : "Crea articolo"}
          </button>
        </div>
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Azioni rapide su scorte critiche</h2>
            <p className="mt-1 text-sm text-slate-500">Aggiorna livello o registra un riordino con log costo e note operative.</p>
          </div>
          <StatusBadge label={`${lowItems.length + outItems.length} alert`} variant={lowItems.length + outItems.length ? "warning" : "success"} />
        </div>
        <div className="mt-4 space-y-4">
          {shoppingRows.length ? (data.items.filter((item) => item.currentLevel !== "ok").map((item) => {
            const actionState = itemActions[item.id] ?? {
              level: item.currentLevel,
              quantity: String(item.reorderThreshold),
              cost: item.costPerUnit ? String(Math.round(item.costPerUnit * item.reorderThreshold * 100) / 100) : "",
              notes: "",
            };

            return (
              <article key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{propertyMap.get(item.propertyId) ?? item.propertyId}</p>
                    <h3 className="mt-1 text-lg font-semibold text-slate-900">{item.name}</h3>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      <StatusBadge label={getCategoryLabel(item.category)} variant="neutral" />
                      <StatusBadge label={getLevelLabel(item.currentLevel)} variant={levelVariants[item.currentLevel]} dot />
                      <StatusBadge label={`Soglia ${item.reorderThreshold} ${item.unit}`} variant="info" />
                    </div>
                    <div className="mt-4 space-y-2 text-sm text-slate-500">
                      <p>Fornitore preferito: <span className="font-medium text-slate-700">{item.preferredSupplier || "Da definire"}</span></p>
                      <p>Costo unitario: <span className="font-medium text-slate-700">{formatEuro(item.costPerUnit)}</span></p>
                      {item.logs[0] ? (
                        <p>
                          Ultimo log: <span className="font-medium text-slate-700">{item.logs[0].action}</span> · {new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(item.logs[0].createdAt))}
                        </p>
                      ) : (
                        <p>Nessun log recente per questo articolo.</p>
                      )}
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:w-[420px]">
                    <FormField
                      label="Livello stock"
                      type="select"
                      value={actionState.level}
                      onChange={(event) => setItemActions((prev) => ({ ...prev, [item.id]: { ...actionState, level: event.target.value as SupplyLevel } }))}
                      options={[
                        { value: "ok", label: "Disponibile" },
                        { value: "low", label: "In esaurimento" },
                        { value: "out", label: "Esaurito" },
                      ]}
                    />
                    <div className="self-end">
                      <button
                        type="button"
                        onClick={() => void updateLevel(item.id)}
                        disabled={busyItemId === item.id}
                        className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Aggiorna livello
                      </button>
                    </div>
                    <FormField
                      label="Quantità riordino"
                      type="number"
                      value={actionState.quantity}
                      onChange={(event) => setItemActions((prev) => ({ ...prev, [item.id]: { ...actionState, quantity: event.target.value } }))}
                    />
                    <FormField
                      label="Costo riordino (€)"
                      type="number"
                      value={actionState.cost}
                      onChange={(event) => setItemActions((prev) => ({ ...prev, [item.id]: { ...actionState, cost: event.target.value } }))}
                    />
                    <FormField
                      label="Note log"
                      type="textarea"
                      rows={3}
                      value={actionState.notes}
                      onChange={(event) => setItemActions((prev) => ({ ...prev, [item.id]: { ...actionState, notes: event.target.value } }))}
                      className="sm:col-span-2"
                    />
                    <button
                      type="button"
                      onClick={() => void restockItem(item.id)}
                      disabled={busyItemId === item.id}
                      className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
                    >
                      {busyItemId === item.id ? "Registro riordino…" : "Registra riordino"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })) : (
            <EmptyState icon="📦" title="Scorte in equilibrio" description="Non ci sono articoli in stato low/out per il filtro selezionato." />
          )}
        </div>
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Inventario completo</h2>
        <div className="mt-4">
          <DataTable<InventoryRow>
            columns={inventoryColumns}
            data={inventoryRows}
            rowKey={(row) => row.id}
            searchable
            searchPlaceholder="Cerca articoli, proprietà o categoria…"
            emptyMessage="Nessun articolo inventariato per il filtro scelto."
          />
        </div>
      </section>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  helper,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  helper: string;
}) {
  return (
    <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-50">{icon}</div>
      <p className="mt-4 text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-slate-950">{value}</p>
      <p className="mt-1 text-sm text-slate-500">{helper}</p>
    </div>
  );
}
