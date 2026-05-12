"use client";

import { useState, useEffect, useCallback } from "react";
import { ErrorState } from "@/components/ui-states";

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
  const [error, setError] = useState<string | null>(null);
  const [selectedProvince, setSelectedProvince] = useState("");
  const [taxCalc, setTaxCalc] = useState<{
    municipality: string;
    guests: number;
    childGuests: number;
    nights: number;
  }>({ municipality: "Forlì", guests: 2, childGuests: 0, nights: 3 });
  const [taxResult, setTaxResult] = useState<TaxResult | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const fetchData = useCallback(async () => {
    setError(null);
    try {
      const [regionsRes, muniRes] = await Promise.all([
        fetch("/api/compliance-engine?action=regions"),
        fetch("/api/compliance-engine?action=municipalities"),
      ]);

      if (!regionsRes.ok || !muniRes.ok) {
        const body = await (regionsRes.ok ? muniRes : regionsRes).json().catch(() => null);
        throw new Error(body?.error ?? "Impossibile caricare il motore compliance.");
      }

      setRegions(await regionsRes.json());
      setMunicipalities(await muniRes.json());
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : "Errore inatteso.");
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

  const filteredMunicipalities = selectedProvince
    ? municipalities.filter((municipality) => municipality.province === selectedProvince)
    : municipalities;
  const municipalityOptions = filteredMunicipalities.length ? filteredMunicipalities : municipalities;

  const handleProvinceChange = (province: string) => {
    setSelectedProvince(province);

    const nextOptions = province
      ? municipalities.filter((municipality) => municipality.province === province)
      : municipalities;

    if (nextOptions.length && !nextOptions.some((municipality) => municipality.name === taxCalc.municipality)) {
      setTaxCalc((current) => ({ ...current, municipality: nextOptions[0].name }));
    }
  };

  const calculateTax = async () => {
    setCalcError(null);
    setIsCalculating(true);
    try {
      const province = municipalityOptions.find((municipality) => municipality.name === taxCalc.municipality)?.province ?? "FC";
      const response = await fetch("/api/compliance-engine", {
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

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Calcolo non disponibile.");
      }

      setTaxResult(payload as TaxResult);
    } catch (calculationError) {
      setTaxResult(null);
      setCalcError(calculationError instanceof Error ? calculationError.message : "Errore inatteso.");
    } finally {
      setIsCalculating(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-1/3 rounded bg-gray-200" />
          <div className="h-32 rounded bg-gray-200" />
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void fetchData()} />;
  }

  return (
    <div className="space-y-8 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">🗺️ Compliance Multi-Regione</h1>
        <p className="mt-1 text-gray-600">
          Motore di compliance configurabile per regione, provincia e comune.
        </p>
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold">Province supportate</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {regions.map((region) => (
            <div key={region.id} className="rounded-lg border bg-white p-4 shadow-sm">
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

      <div className="rounded-lg border bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">🧮 Calcolatore Tassa di Soggiorno</h2>
            <p className="text-sm text-gray-500">Filtra per provincia e verifica subito il risultato con gestione esplicita degli errori.</p>
          </div>
          <label className="text-sm font-medium text-gray-700">
            Provincia
            <select
              value={selectedProvince}
              onChange={(event) => handleProvinceChange(event.target.value)}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm sm:w-52"
            >
              <option value="">Tutte le province</option>
              {regions.map((region) => (
                <option key={region.provinceCode} value={region.provinceCode}>{region.provinceName}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Comune</label>
            <select
              value={taxCalc.municipality}
              onChange={(event) => setTaxCalc((current) => ({ ...current, municipality: event.target.value }))}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            >
              {municipalityOptions.map((municipality) => (
                <option key={`${municipality.province}-${municipality.name}`} value={municipality.name}>
                  {municipality.name} ({municipality.province}) — €{municipality.rate}/p/n
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Ospiti</label>
            <input
              type="number"
              min={0}
              value={taxCalc.guests}
              onChange={(event) => setTaxCalc((current) => ({ ...current, guests: parseInt(event.target.value, 10) || 0 }))}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Bambini esenti</label>
            <input
              type="number"
              min={0}
              value={taxCalc.childGuests}
              onChange={(event) => setTaxCalc((current) => ({ ...current, childGuests: parseInt(event.target.value, 10) || 0 }))}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Notti</label>
            <input
              type="number"
              min={0}
              value={taxCalc.nights}
              onChange={(event) => setTaxCalc((current) => ({ ...current, nights: parseInt(event.target.value, 10) || 0 }))}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            onClick={() => void calculateTax()}
            disabled={isCalculating}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {isCalculating ? "Calcolo in corso…" : "Calcola"}
          </button>
          {calcError ? <p className="text-sm text-rose-600">{calcError}</p> : null}
        </div>

        {taxResult ? (
          <div className="mt-4 rounded-lg bg-indigo-50 p-4">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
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
            {taxResult.exemptions.length > 0 ? (
              <div className="mt-3">
                <p className="mb-1 text-xs text-gray-500">Esenzioni disponibili:</p>
                <ul className="list-inside list-disc text-sm text-gray-700">
                  {taxResult.exemptions.map((exemption) => <li key={exemption}>{exemption}</li>)}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold">Comuni configurati ({municipalityOptions.length})</h2>
        <div className="overflow-hidden rounded-lg border bg-white shadow-sm">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Comune</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Provincia</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Tariffa/p/n</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {municipalityOptions.map((municipality) => (
                <tr key={`${municipality.province}-${municipality.name}`}>
                  <td className="px-4 py-3 text-sm font-medium">{municipality.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{municipality.province}</td>
                  <td className="px-4 py-3 text-sm font-mono">€{municipality.rate.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
