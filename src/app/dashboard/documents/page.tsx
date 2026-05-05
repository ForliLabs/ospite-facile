"use client";

import { useState } from "react";
import { DataTable, StatusBadge, type Column } from "@/components/ui";
import {
  getDocumentTypeLabel,
  getVerificationStatusLabel,
  type DocumentType,
  type OcrExtractedData,
} from "@/lib/document-ocr";

interface ProcessingResult {
  extracted: OcrExtractedData;
  validation: { valid: boolean; errors: string[]; warnings: string[] };
  alloggiatiData: Record<string, string> | null;
}

type PrefillRow = Record<string, unknown> & {
  id: string;
  field: string;
  value: string;
};

const prefillColumns: Column<PrefillRow>[] = [
  { key: "field", header: "Campo", sortable: true },
  { key: "value", header: "Valore", sortable: true },
];

export default function DocumentsPage() {
  const [selectedType, setSelectedType] = useState<DocumentType>("passport");
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<ProcessingResult | null>(null);
  const [manualData, setManualData] = useState<Partial<OcrExtractedData>>({});

  const processDocument = async () => {
    setProcessing(true);
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ocr_process",
          imageData: "simulated_image_data",
          documentType: selectedType,
        }),
      });
      const data = await res.json();
      setResult(data);
      setManualData(data.extracted);
    } catch {
      // ignore
    } finally {
      setProcessing(false);
    }
  };

  const updateField = (field: string, value: string) => {
    setManualData((prev) => ({ ...prev, [field]: value }));
  };

  const revalidate = async () => {
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "validate", extractedData: manualData }),
      });
      const validation = await res.json();
      setResult((prev) => prev ? { ...prev, validation } : null);
    } catch {
      // ignore
    }
  };

  const prefillRows: PrefillRow[] = result?.alloggiatiData
    ? Object.entries(result.alloggiatiData).map(([key, value]) => ({
        id: key,
        field: key,
        value: value || "—",
      }))
    : [];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">🪪 Verifica Documenti & OCR</h1>
        <p className="text-gray-600 mt-1">
          Scansiona documenti d&apos;identità per pre-compilare automaticamente il modulo Alloggiati Web
        </p>
      </div>

      <div className="bg-white rounded-lg border p-6 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Carica Documento</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          {(["passport", "id_card", "driving_license"] as DocumentType[]).map((type) => (
            <button
              key={type}
              onClick={() => setSelectedType(type)}
              className={`p-4 rounded-lg border-2 text-center transition-colors ${
                selectedType === type
                  ? "border-indigo-500 bg-indigo-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <span className="text-2xl">{type === "passport" ? "🛂" : "🪪"}</span>
              <p className="text-sm font-medium mt-1">{getDocumentTypeLabel(type)}</p>
            </button>
          ))}
        </div>

        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center mb-4">
          <span className="text-4xl">📸</span>
          <p className="text-gray-600 mt-2">Trascina una foto del documento qui</p>
          <p className="text-xs text-gray-400 mt-1">
            Supporta: JPG, PNG, PDF — max 10MB
          </p>
          <p className="text-xs text-gray-400 mt-1">
            🔒 I documenti sono crittografati e cancellati automaticamente dopo il periodo di ritenzione legale
          </p>
        </div>

        <button
          onClick={processDocument}
          disabled={processing}
          className="w-full px-4 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50"
        >
          {processing ? "⏳ Elaborazione OCR..." : "🔍 Avvia Elaborazione OCR"}
        </button>
      </div>

      {result && (
        <div className="space-y-6">
          <div className={`rounded-lg border p-4 ${
            result.validation.valid ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"
          }`}>
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-medium">
                {result.validation.valid ? "Dati validi" : "Dati incompleti — completamento manuale richiesto"}
              </h3>
              <StatusBadge label={result.validation.valid ? "Pronto" : "Da verificare"} variant={result.validation.valid ? "success" : "warning"} dot />
            </div>
            {result.validation.errors.length > 0 && (
              <ul className="text-sm text-red-700 list-disc list-inside mt-2">
                {result.validation.errors.map((error, index) => <li key={index}>{error}</li>)}
              </ul>
            )}
            {result.validation.warnings.length > 0 && (
              <ul className="text-sm text-yellow-700 list-disc list-inside mt-2">
                {result.validation.warnings.map((warning, index) => <li key={index}>{warning}</li>)}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-lg border p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Dati Estratti</h2>
            <p className="text-sm text-gray-500 mb-4">
              Verifica e correggi i dati estratti dall&apos;OCR prima di inviare ad Alloggiati Web
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { key: "firstName", label: "Nome" },
                { key: "lastName", label: "Cognome" },
                { key: "dateOfBirth", label: "Data di Nascita", type: "date" },
                { key: "placeOfBirth", label: "Luogo di Nascita" },
                { key: "nationality", label: "Nazionalità" },
                { key: "documentNumber", label: "Numero Documento" },
                { key: "issuedBy", label: "Rilasciato da" },
                { key: "expiryDate", label: "Scadenza", type: "date" },
                { key: "sex", label: "Sesso" },
              ].map(({ key, label, type }) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                  <input
                    type={type ?? "text"}
                    value={(manualData as Record<string, string>)[key] ?? ""}
                    onChange={(e) => updateField(key, e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    placeholder={`Inserisci ${label.toLowerCase()}`}
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-4">
              <button
                onClick={revalidate}
                className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-200"
              >
                🔄 Rivalida
              </button>
              <button
                className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700"
              >
                📤 Invia ad Alloggiati Web
              </button>
            </div>
          </div>

          {result.alloggiatiData && (
            <div className="bg-white rounded-lg border p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <h2 className="text-lg font-semibold">📋 Pre-compilazione Alloggiati Web</h2>
                <StatusBadge label="Pronta per invio" variant="info" />
              </div>
              <DataTable<PrefillRow>
                columns={prefillColumns}
                data={prefillRows}
                rowKey={(row) => row.id}
                searchable
                searchPlaceholder="Cerca campo Alloggiati..."
                emptyMessage="Dati Alloggiati non disponibili."
              />
            </div>
          )}

          <div className="bg-white rounded-lg border p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">ℹ️ Informazioni</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-500">Tipo documento</span>
                <p className="font-medium">{getDocumentTypeLabel(selectedType)}</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-500">Confidenza OCR</span>
                <p className="font-medium">{Math.round((result.extracted.confidence ?? 0) * 100)}%</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg space-y-2">
                <span className="text-gray-500">Stato</span>
                <StatusBadge label={getVerificationStatusLabel("extracted")} variant="info" dot />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
