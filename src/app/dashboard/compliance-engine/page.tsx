"use client";

import { useState, useEffect, useCallback } from "react";

interface Municipality {
  name: string;
  province: string;
  rate: number;
}

interface Region {
  id: string;
  regionName: string;
  provinceName: string;
  provinceCode: string;
  municipalityCount: number;
  questura: string;
}

interface TaxResult {
  totalTax: number;
  taxableGuests: number;
  taxableNights: number;
  rate: number;
  exemptions: string[];
}

export default function ComplianceEnginePage() {
  const [regions, setRegions] = useState<Region[]>([]);
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProvince, setSelectedProvince] = useState("");
  const [taxCalc, setTaxCalc] = useState<{
    municipality: string;
    guests: number;
    childGuests: number;
    nights: number;
  }>({ municipality: "Forlì", guests: 2, childGuests: 0, nights: 3 });
  const [taxResult, setTaxResult] = useState<TaxResult | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [regionsRes, muniRes] = await Promise.all([
        fetch("/api/compliance-engine?action=regions"),
        fetch("/api/compliance-engine?action=municipalities"),
      ]);
      setRegions(await regionsRes.json());
      setMunicipalities(await muniRes.json());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const calculateTax = async () => {
    try {
      const province = municipalities.find(m => m.name === taxCalc.municipality)?.province ?? "FC";
      const res = await fetch("/api/compliance-engine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "calculate_tax",
          municipality: taxCalc.municipality,
          province,
          guests: taxCalc.guests,
          childGuests: taxCalc.childGuests,
          nights: taxCalc.nights,
        }),
      });
      setTaxResult(await res.json());
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-32 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  const filteredMunicipalities = selectedProvince
    ? municipalities.filter(m => m.province === selectedProvince)
    : municipalities;

  return (
    <div className="p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">🗺️ Compliance Multi-Regione</h1>
        <p className="text-gray-600 mt-1">
          Motore di compliance configurabile per regione, provincia e comune
        </p>
      </div>

      {/* Regions Grid */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Province Supportate</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {regions.map((region) => (
            <div key={region.id} className="bg-white rounded-lg border p-4 shadow-sm">
              <h3 className="font-semibold text-gray-900">{region.provinceName}</h3>
              <p className="text-xs text-gray-500">{region.regionName}</p>
              <div className="mt-3 space-y-1 text-sm">
                <p><span className="text-gray-500">Codice:</span> {region.provinceCode}</p>
                <p><span className="text-gray-500">Comuni:</span> {region.municipalityCount}</p>
                <p><span className="text-gray-500">Questura:</span> {region.questura}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tax Calculator */}
      <div className="bg-white rounded-lg border p-6 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">🧮 Calcolatore Tassa di Soggiorno</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Comune</label>
            <select
              value={taxCalc.municipality}
              onChange={(e) => setTaxCalc(prev => ({ ...prev, municipality: e.target.value }))}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            >
              {municipalities.map(m => (
                <option key={`${m.province}-${m.name}`} value={m.name}>
                  {m.name} ({m.province}) — €{m.rate}/p/n
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ospiti</label>
            <input
              type="number"
              min={0}
              value={taxCalc.guests}
              onChange={(e) => setTaxCalc(prev => ({ ...prev, guests: parseInt(e.target.value) || 0 }))}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bambini esenti</label>
            <input
              type="number"
              min={0}
              value={taxCalc.childGuests}
              onChange={(e) => setTaxCalc(prev => ({ ...prev, childGuests: parseInt(e.target.value) || 0 }))}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notti</label>
            <input
              type="number"
              min={0}
              value={taxCalc.nights}
              onChange={(e) => setTaxCalc(prev => ({ ...prev, nights: parseInt(e.target.value) || 0 }))}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>
        </div>
        <button
          onClick={calculateTax}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
        >
          Calcola
        </button>

        {taxResult && (
          <div className="mt-4 p-4 bg-indigo-50 rounded-lg">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-gray-500">Tassa Totale</p>
                <p className="text-2xl font-bold text-indigo-700">€{taxResult.totalTax.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Tariffa</p>
                <p className="text-lg font-semibold">€{taxResult.rate}/p/n</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Ospiti tassabili</p>
                <p className="text-lg font-semibold">{taxResult.taxableGuests}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Notti tassabili</p>
                <p className="text-lg font-semibold">{taxResult.taxableNights}</p>
              </div>
            </div>
            {taxResult.exemptions.length > 0 && (
              <div className="mt-3">
                <p className="text-xs text-gray-500 mb-1">Esenzioni disponibili:</p>
                <ul className="text-sm text-gray-700 list-disc list-inside">
                  {taxResult.exemptions.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Municipality Table */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Comuni Configurati ({filteredMunicipalities.length})</h2>
          <select
            value={selectedProvince}
            onChange={(e) => setSelectedProvince(e.target.value)}
            className="rounded-lg border px-3 py-1.5 text-sm"
          >
            <option value="">Tutte le province</option>
            {regions.map(r => (
              <option key={r.provinceCode} value={r.provinceCode}>{r.provinceName}</option>
            ))}
          </select>
        </div>
        <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Comune</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Provincia</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Tariffa/p/n</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredMunicipalities.map((mun) => (
                <tr key={`${mun.province}-${mun.name}`}>
                  <td className="px-4 py-3 text-sm font-medium">{mun.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{mun.province}</td>
                  <td className="px-4 py-3 text-sm font-mono">€{mun.rate.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
