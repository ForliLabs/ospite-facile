"use client";

import { DataTable, StatusBadge, type Column } from "@/components/ui";
import {
  getCategoryLabel,
  getLevelLabel,
  DEFAULT_INVENTORY_ITEMS,
  generateShoppingList,
} from "@/lib/inventory-manager";
import type { SupplyCategory, SupplyLevel } from "@/lib/inventory-manager";
import { properties } from "@/lib/data";
import { SampleDataBanner } from "@/components/sample-data-banner";

const sampleInventory = DEFAULT_INVENTORY_ITEMS.map((item, i) => ({
  ...item,
  id: `inv-${i + 1}`,
  propertyId: properties[i % properties.length]?.id ?? "p1",
  propertyName: properties[i % properties.length]?.name ?? "Proprietà",
  currentLevel: (i % 5 === 0 ? "out" : i % 3 === 0 ? "low" : "ok") as SupplyLevel,
}));

const shoppingList = generateShoppingList(sampleInventory);

type ShoppingRow = Record<string, unknown> & {
  id: string;
  itemName: string;
  propertyName: string;
  category: SupplyCategory;
  categoryLabel: string;
  currentLevel: SupplyLevel;
  currentLevelLabel: string;
  estimatedCost: number;
  estimatedCostLabel: string;
};

type InventoryRow = Record<string, unknown> & {
  id: string;
  name: string;
  propertyName: string;
  category: SupplyCategory;
  categoryLabel: string;
  currentLevel: SupplyLevel;
  currentLevelLabel: string;
  unit: string;
  costPerUnit: number;
  costPerUnitLabel: string;
  reorderThreshold: number;
};

const categoryOrder: SupplyCategory[] = ["linens", "toiletries", "cleaning", "kitchen", "general"];
const levelVariants: Record<SupplyLevel, "success" | "warning" | "error"> = {
  ok: "success",
  low: "warning",
  out: "error",
};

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
    header: "Costo stimato",
    sortable: true,
    render: (row) => row.estimatedCostLabel,
  },
];

const inventoryColumns: Column<InventoryRow>[] = [
  { key: "name", header: "Articolo", sortable: true },
  { key: "propertyName", header: "Proprietà", sortable: true },
  { key: "categoryLabel", header: "Categoria", sortable: true },
  { key: "unit", header: "Unità", sortable: true },
  {
    key: "costPerUnit",
    header: "Costo / unità",
    sortable: true,
    render: (row) => row.costPerUnitLabel,
  },
  { key: "reorderThreshold", header: "Soglia", sortable: true },
  {
    key: "currentLevelLabel",
    header: "Disponibilità",
    sortable: true,
    render: (row) => <StatusBadge label={row.currentLevelLabel} variant={levelVariants[row.currentLevel]} dot />,
  },
];

export default function InventoryPage() {
  const lowCount = sampleInventory.filter((i) => i.currentLevel === "low").length;
  const outCount = sampleInventory.filter((i) => i.currentLevel === "out").length;

  const shoppingRows: ShoppingRow[] = shoppingList.map((item, index) => ({
    id: `${item.propertyId}-${item.itemName}-${index}`,
    itemName: item.itemName,
    propertyName: item.propertyName,
    category: item.category,
    categoryLabel: getCategoryLabel(item.category),
    currentLevel: item.currentLevel,
    currentLevelLabel: getLevelLabel(item.currentLevel),
    estimatedCost: item.estimatedCost,
    estimatedCostLabel: `€${item.estimatedCost.toFixed(2)}`,
  }));

  const inventoryRows: InventoryRow[] = [...sampleInventory]
    .sort((a, b) => categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category))
    .map((item) => ({
      id: item.id,
      name: item.name,
      propertyName: item.propertyName,
      category: item.category,
      categoryLabel: getCategoryLabel(item.category),
      currentLevel: item.currentLevel,
      currentLevelLabel: getLevelLabel(item.currentLevel),
      unit: item.unit,
      costPerUnit: item.costPerUnit,
      costPerUnitLabel: `€${item.costPerUnit}/${item.unit}`,
      reorderThreshold: item.reorderThreshold,
    }));

  return (
    <div className="space-y-8">
      <SampleDataBanner />
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Gestione Scorte</h1>
        <p className="mt-2 text-sm text-slate-500">
          Inventario per proprietà, segnalazioni cleaner, soglie riordino automatiche e costi per P&amp;L.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Articoli totali</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{sampleInventory.length}</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">⚠ In esaurimento</p>
          <p className="mt-2 text-3xl font-bold text-amber-600">{lowCount}</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">🚨 Esauriti</p>
          <p className="mt-2 text-3xl font-bold text-red-600">{outCount}</p>
        </div>
      </section>

      {shoppingRows.length > 0 && (
        <section className="rounded-3xl border border-red-100 bg-red-50 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-red-900">🛒 Lista della spesa</h2>
          <p className="mt-1 text-sm text-red-700">Articoli da rifornire urgentemente</p>
          <div className="mt-4">
            <DataTable<ShoppingRow>
              columns={shoppingColumns}
              data={shoppingRows}
              rowKey={(row) => row.id}
              searchable
              searchPlaceholder="Cerca item in riordino..."
            />
          </div>
        </section>
      )}

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Inventario completo</h2>
        <div className="mt-4">
          <DataTable<InventoryRow>
            columns={inventoryColumns}
            data={inventoryRows}
            rowKey={(row) => row.id}
            searchable
            searchPlaceholder="Cerca articoli, proprietà o categoria..."
          />
        </div>
      </section>
    </div>
  );
}
