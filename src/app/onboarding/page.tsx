"use client";

import { useState } from "react";
import {
  ONBOARDING_STEPS,
  ROMAGNA_DEFAULTS,
  getCompletionPercentage,
  getEstimatedTimeRemaining,
  getNextStep,
  getPreviousStep,
  createOnboardingState,
  type OnboardingState,
  type OnboardingStep,
  type PropertyImportData,
} from "@/lib/onboarding-client";

export default function OnboardingPage() {
  const [state, setState] = useState<OnboardingState>(createOnboardingState());
  const [importUrl, setImportUrl] = useState("");
  const [importLoading, setImportLoading] = useState(false);

  const currentStepConfig = ONBOARDING_STEPS.find(s => s.id === state.currentStep)!;
  const completion = getCompletionPercentage(state);
  const timeRemaining = getEstimatedTimeRemaining(state);
  const currentIndex = ONBOARDING_STEPS.findIndex(s => s.id === state.currentStep);

  const goToStep = (step: OnboardingStep) => {
    setState(prev => ({ ...prev, currentStep: step, lastUpdatedAt: new Date().toISOString() }));
  };

  const completeStep = () => {
    setState(prev => {
      const next = getNextStep(prev.currentStep);
      return {
        ...prev,
        completedSteps: [...prev.completedSteps, prev.currentStep],
        currentStep: next ?? prev.currentStep,
        lastUpdatedAt: new Date().toISOString(),
      };
    });
  };

  const skipStep = () => {
    setState(prev => {
      const next = getNextStep(prev.currentStep);
      return {
        ...prev,
        skippedSteps: [...prev.skippedSteps, prev.currentStep],
        currentStep: next ?? prev.currentStep,
        lastUpdatedAt: new Date().toISOString(),
      };
    });
  };

  const goBack = () => {
    const prev = getPreviousStep(state.currentStep);
    if (prev) goToStep(prev);
  };

  const applyDefaults = () => {
    setState(prev => ({
      ...prev,
      propertyData: { ...ROMAGNA_DEFAULTS, ...prev.propertyData },
      lastUpdatedAt: new Date().toISOString(),
    }));
  };

  const importAirbnb = async () => {
    if (!importUrl) return;
    setImportLoading(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "import_airbnb", url: importUrl }),
      });
      if (res.ok) {
        const data: PropertyImportData = await res.json();
        setState(prev => ({
          ...prev,
          propertyData: { ...prev.propertyData, ...data },
          lastUpdatedAt: new Date().toISOString(),
        }));
      }
    } catch {
      // ignore
    } finally {
      setImportLoading(false);
    }
  };

  const updateProperty = (field: string, value: string | number) => {
    setState(prev => ({
      ...prev,
      propertyData: { ...prev.propertyData, [field]: value },
      lastUpdatedAt: new Date().toISOString(),
    }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">🏠 Configura Ospite Facile</h1>
          <p className="text-gray-600 mt-2">
            Prepara la tua prima proprietà in meno di 10 minuti
          </p>
          <div className="flex items-center justify-center gap-4 mt-4 text-sm text-gray-500">
            <span>⏱ ~{timeRemaining} min rimanenti</span>
            <span>📊 {completion}% completato</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            {ONBOARDING_STEPS.map((step, i) => {
              const isCompleted = state.completedSteps.includes(step.id);
              const isSkipped = state.skippedSteps.includes(step.id);
              const isCurrent = step.id === state.currentStep;

              return (
                <button
                  key={step.id}
                  onClick={() => goToStep(step.id)}
                  className={`flex flex-col items-center gap-1 ${
                    isCurrent ? "text-indigo-600" :
                    isCompleted ? "text-green-600" :
                    isSkipped ? "text-gray-400" : "text-gray-300"
                  }`}
                >
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm border-2 ${
                    isCurrent ? "border-indigo-600 bg-indigo-50" :
                    isCompleted ? "border-green-500 bg-green-50" :
                    "border-gray-200"
                  }`}>
                    {isCompleted ? "✓" : isSkipped ? "—" : i + 1}
                  </span>
                  <span className="text-xs hidden md:block">{step.title}</span>
                </button>
              );
            })}
          </div>
          <div className="h-2 bg-gray-200 rounded-full">
            <div
              className="h-2 bg-indigo-600 rounded-full transition-all duration-300"
              style={{ width: `${completion}%` }}
            />
          </div>
        </div>

        {/* Step Content */}
        <div className="bg-white rounded-xl border shadow-sm p-8">
          <div className="flex items-center gap-3 mb-6">
            <span className="text-3xl">{currentStepConfig.icon}</span>
            <div>
              <h2 className="text-xl font-bold text-gray-900">{currentStepConfig.title}</h2>
              <p className="text-gray-500 text-sm">{currentStepConfig.description}</p>
            </div>
          </div>

          {/* Step-specific content */}
          {state.currentStep === "welcome" && (
            <div className="space-y-4">
              <p className="text-gray-700">
                Benvenuto su <strong>Ospite Facile</strong>! In pochi passi configurerai la tua prima proprietà
                per gestire prenotazioni, compliance e comunicazioni con gli ospiti.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { icon: "📋", title: "Compliance automatica", desc: "Alloggiati Web, tassa di soggiorno, ISTAT" },
                  { icon: "📅", title: "Calendario unificato", desc: "Sincronizza Airbnb, Booking.com e prenotazioni dirette" },
                  { icon: "💬", title: "Comunicazioni", desc: "Messaggi automatici pre-arrivo e post-soggiorno" },
                ].map(item => (
                  <div key={item.title} className="p-4 bg-gray-50 rounded-lg">
                    <span className="text-2xl">{item.icon}</span>
                    <h3 className="font-medium mt-2">{item.title}</h3>
                    <p className="text-sm text-gray-500">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {state.currentStep === "property_details" && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-medium text-blue-800 mb-2">📥 Importa da Airbnb</h3>
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="https://www.airbnb.it/rooms/12345678"
                    value={importUrl}
                    onChange={(e) => setImportUrl(e.target.value)}
                    className="flex-1 rounded-lg border px-3 py-2 text-sm"
                  />
                  <button
                    onClick={importAirbnb}
                    disabled={importLoading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
                  >
                    {importLoading ? "Importo..." : "Importa"}
                  </button>
                </div>
              </div>

              <button
                onClick={applyDefaults}
                className="text-sm text-indigo-600 hover:text-indigo-800"
              >
                ⚡ Applica defaults per la Romagna
              </button>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome proprietà</label>
                  <input
                    type="text"
                    value={state.propertyData.name ?? ""}
                    onChange={(e) => updateProperty("name", e.target.value)}
                    placeholder="Es. Appartamento Centro Storico"
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Indirizzo</label>
                  <input
                    type="text"
                    value={state.propertyData.address ?? ""}
                    onChange={(e) => updateProperty("address", e.target.value)}
                    placeholder="Via delle Torri 18, Forlì"
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Città</label>
                  <input
                    type="text"
                    value={state.propertyData.city ?? ""}
                    onChange={(e) => updateProperty("city", e.target.value)}
                    placeholder="Forlì"
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tariffa/notte (€)</label>
                  <input
                    type="number"
                    value={state.propertyData.nightlyRate ?? ""}
                    onChange={(e) => updateProperty("nightlyRate", parseFloat(e.target.value) || 0)}
                    placeholder="85"
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {state.currentStep === "ical_setup" && (
            <div className="space-y-4">
              <p className="text-gray-700">Collega i tuoi calendari per sincronizzare automaticamente le prenotazioni.</p>
              <div className="space-y-3">
                {["Airbnb", "Booking.com", "Vrbo"].map(channel => (
                  <div key={channel} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium text-sm w-28">{channel}</span>
                    <input
                      type="url"
                      placeholder={`URL feed iCal ${channel}`}
                      className="flex-1 rounded-lg border px-3 py-2 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {state.currentStep === "tax_config" && (
            <div className="space-y-4">
              <p className="text-gray-700">Configura la tassa di soggiorno per il tuo comune.</p>
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  💡 La tariffa viene configurata automaticamente in base al comune selezionato.
                  Per {state.propertyData.city ?? "Forlì"}: €{state.propertyData.city === "Cesena" ? "2.50" : "2.00"}/persona/notte
                </p>
              </div>
            </div>
          )}

          {state.currentStep === "cleaning_team" && (
            <div className="space-y-4">
              <p className="text-gray-700">Importa le prenotazioni esistenti da un CSV Airbnb per partire subito con dati reali.</p>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">
                  L&apos;import CSV è disponibile via API e può essere eseguito anche più tardi dal dashboard,
                  creando automaticamente le proprietà mancanti e associando le prenotazioni importate.
                </p>
              </div>
            </div>
          )}

          {state.currentStep === "communication_templates" && (
            <div className="space-y-4">
              <p className="text-gray-700">Scegli i modelli di messaggio da inviare automaticamente.</p>
              <div className="space-y-2">
                {["Conferma prenotazione", "Pre-arrivo (48h)", "Giorno del check-in", "Richiesta recensione"].map(template => (
                  <label key={template} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded" />
                    <span className="text-sm">{template}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {state.currentStep === "compliance_checklist" && (
            <div className="space-y-4">
              <p className="text-gray-700">Verifica che la tua proprietà soddisfi i requisiti normativi.</p>
              <div className="space-y-2">
                {[
                  "Codice CIN registrato",
                  "Credenziali Alloggiati Web configurate",
                  "Tassa di soggiorno registrata presso il comune",
                  "Estintore e kit primo soccorso",
                  "Rilevatore di fumo installato",
                ].map(item => (
                  <label key={item} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
                    <input type="checkbox" className="rounded" />
                    <span className="text-sm">{item}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {state.currentStep === "review_launch" && (
            <div className="space-y-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                <span className="text-4xl">🎉</span>
                <h3 className="text-xl font-bold text-green-800 mt-2">Tutto pronto!</h3>
                <p className="text-green-700 mt-1">
                  La tua proprietà {state.propertyData.name ? `"${state.propertyData.name}"` : ""} è configurata.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-500">Passaggi completati</span>
                  <p className="font-bold text-lg">{state.completedSteps.length}/{ONBOARDING_STEPS.length}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-500">Passaggi saltati</span>
                  <p className="font-bold text-lg">{state.skippedSteps.length}</p>
                </div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t">
            <button
              onClick={goBack}
              disabled={currentIndex === 0}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-30 text-sm"
            >
              ← Indietro
            </button>
            <div className="flex gap-2">
              {!currentStepConfig.required && state.currentStep !== "review_launch" && (
                <button
                  onClick={skipStep}
                  className="px-4 py-2 text-gray-500 hover:text-gray-700 text-sm"
                >
                  Salta
                </button>
              )}
              {state.currentStep === "review_launch" ? (
                <a
                  href="/dashboard"
                  className="px-6 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700"
                >
                  Vai alla Dashboard →
                </a>
              ) : (
                <button
                  onClick={completeStep}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
                >
                  Continua →
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
