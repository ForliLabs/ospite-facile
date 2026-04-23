import {
  getCategoryLabel,
  getLevelColor,
  getLevelLabel,
  DEFAULT_INVENTORY_ITEMS,
  generateShoppingList,
  groupByCategory,
} from "@/lib/inventory-manager";
import type { SupplyCategory, SupplyLevel } from "@/lib/inventory-manager";
import { properties } from "@/lib/data";

// Build sample inventory from defaults with random levels
const sampleInventory = DEFAULT_INVENTORY_ITEMS.map((item, i) => ({
  ...item,
  id: `inv-${i + 1}`,
  propertyId: properties[i % properties.length]?.id ?? "p1",
  propertyName: properties[i % properties.length]?.name ?? "Proprietà",
  currentLevel: (i % 5 === 0 ? "out" : i % 3 === 0 ? "low" : "ok") as SupplyLevel,
}));

const shoppingList = generateShoppingList(sampleInventory);
const categorized = groupByCategory(sampleInventory);

const categoryOrder: SupplyCategory[] = ["linens", "toiletries", "cleaning", "kitchen", "general"];

export default function InventoryPage() {
  const lowCount = sampleInventory.filter((i) => i.currentLevel === "low").length;
  const outCount = sampleInventory.filter((i) => i.currentLevel === "out").length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Gestione Scorte</h1>
        <p className="mt-2 text-sm text-slate-500">
          Inventario per proprietà, segnalazioni cleaner, soglie riordino automatiche e costi per P&amp;L.
        </p>
      </div>

      {/* Stats */}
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

      {/* Shopping List */}
      {shoppingList.length > 0 && (
        <section className="rounded-3xl border border-red-100 bg-red-50 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-red-900">🛒 Lista della spesa</h2>
          <p className="mt-1 text-sm text-red-700">Articoli da rifornire urgentemente</p>
          <div className="mt-4 space-y-2">
            {shoppingList.map((item, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm">
                <div>
                  <span className="font-medium text-slate-900">{item.itemName}</span>
                  <span className="ml-2 text-xs text-slate-500">({item.propertyName})</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${getLevelColor(item.currentLevel)}`}>
                    {getLevelLabel(item.currentLevel)}
                  </span>
                  <span className="text-xs text-slate-500">~€{item.estimatedCost.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Inventory by Category */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Inventario per categoria</h2>
        {categoryOrder.map((category) => {
          const items = categorized.get(category);
          if (!items || items.length === 0) return null;

          return (
            <div key={category} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
              <h3 className="font-semibold text-slate-900">{getCategoryLabel(category)}</h3>
              <div className="mt-3 space-y-2">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-2.5 text-sm">
                    <div className="flex items-center gap-3">
                      <span className="text-slate-900">{item.name}</span>
                      <span className="text-xs text-slate-400">({item.propertyName})</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-500">{item.unit} · €{item.costPerUnit}/{item.unit}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getLevelColor(item.currentLevel)}`}>
                        {getLevelLabel(item.currentLevel)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
