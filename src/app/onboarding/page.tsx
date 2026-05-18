"use client";

import { FormField } from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { useUnsavedChanges } from "@/lib/use-unsaved-changes";
import {
  ONBOARDING_STEPS,
  ROMAGNA_DEFAULTS,
  createOnboardingState,
  getCompletionPercentage,
  getEstimatedTimeRemaining,
  getNextStep,
  getPreviousStep,
  type OnboardingState,
  type OnboardingStep,
  type PropertyImportData,
} from "@/lib/onboarding-client";
import { useState } from "react";

const STEP_GUIDANCE: Record<OnboardingStep, { title: string; bullets: string[] }> = {
  welcome: {
    title: "Come funziona il setup",
    bullets: [
      "Ti guidiamo nella configurazione minima per andare live senza dimenticare la compliance.",
      "Puoi saltare i passaggi opzionali e completarli più tardi dal dashboard.",
      "Il riepilogo finale ti mostra cosa manca prima del primo check-in.",
    ],
  },
  property_details: {
    title: "Dati minimi richiesti",
    bullets: [
      "Nome, indirizzo e città servono per creare la proprietà e attivare le automazioni.",
      "Puoi importare i dati da Airbnb oppure partire dai default per la Romagna.",
      "La tariffa notte viene usata per i report iniziali e il booking site diretto.",
    ],
  },
  ical_setup: {
    title: "Quando conviene collegare i calendar feed",
    bullets: [
      "Collega almeno Airbnb o Booking.com se stai già ricevendo prenotazioni.",
      "Se non hai ancora calendari esterni puoi saltare questo passaggio.",
      "Evita doppie prenotazioni sincronizzando tutti i canali principali.",
    ],
  },
  tax_config: {
    title: "Impostazione fiscale iniziale",
    bullets: [
      "La città selezionata suggerisce la tariffa base della tassa di soggiorno.",
      "Potrai rifinire esenzioni e regole comunali dal dashboard fiscale.",
      "Completa questo step prima di aprire le prenotazioni dirette.",
    ],
  },
  cleaning_team: {
    title: "Import storico facoltativo",
    bullets: [
      "Utile se vuoi popolare il calendario con prenotazioni già esistenti.",
      "Puoi farlo anche più tardi dal centro importazioni.",
      "Serve soprattutto per chi sta migrando da Airbnb o CSV manuali.",
    ],
  },
  communication_templates: {
    title: "Automazioni consigliate",
    bullets: [
      "Attiva i messaggi pre-arrivo e check-in per ridurre richieste manuali.",
      "Mantieni la conferma prenotazione attiva per tutti i canali.",
      "Puoi personalizzare i testi dopo il lancio iniziale.",
    ],
  },
  compliance_checklist: {
    title: "Controllo minimo prima del lancio",
    bullets: [
      "Verifica documenti e credenziali normative per evitare blocchi operativi.",
      "Le voci non completate diventeranno alert nel dashboard.",
      "Spunta solo ciò che è davvero già pronto.",
    ],
  },
  review_launch: {
    title: "Ultimo controllo",
    bullets: [
      "Controlla i dati essenziali della proprietà prima di entrare nel dashboard.",
      "I passaggi opzionali saltati possono essere completati più avanti.",
      "Dopo il lancio avrai subito accesso alle prossime azioni consigliate.",
    ],
  },
};

export default function OnboardingPage() {
  const [state, setState] = useState<OnboardingState>(createOnboardingState());
  const [importUrl, setImportUrl] = useState("");
  const [importLoading, setImportLoading] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const { pushToast } = useToast();

  // Protect against accidental navigation when the user has made progress
  const hasProgress = state.completedSteps.length > 0 || state.currentStep !== "welcome";
  useUnsavedChanges(hasProgress && state.currentStep !== "review_launch");

  const currentStepConfig = ONBOARDING_STEPS.find((step) => step.id === state.currentStep)!;
  const completion = getCompletionPercentage(state);
  const timeRemaining = getEstimatedTimeRemaining(state);
  const currentIndex = ONBOARDING_STEPS.findIndex((step) => step.id === state.currentStep);
  const nextStep = getNextStep(state.currentStep);
  const guidance = STEP_GUIDANCE[state.currentStep];

  const goToStep = (step: OnboardingStep) => {
    setStepError(null);
    setFieldErrors({});
    setState((prev) => ({ ...prev, currentStep: step, lastUpdatedAt: new Date().toISOString() }));
  };

  const validateCurrentStep = () => {
    if (state.currentStep === "property_details") {
      const missing = [
        !state.propertyData.name ? "nome proprietà" : null,
        !state.propertyData.address ? "indirizzo" : null,
        !state.propertyData.city ? "città" : null,
        !state.propertyData.nightlyRate ? "tariffa/notte" : null,
      ].filter(Boolean);

      if (missing.length) {
        const message = `Completa: ${missing.join(", ")}.`;
        setStepError(message);
        pushToast({ title: "Dati mancanti", description: message, variant: "error" });
        return false;
      }
    }

    if (state.currentStep === "tax_config" && !state.propertyData.city) {
      const message = "Seleziona prima la città della proprietà per configurare la tassa di soggiorno.";
      setStepError(message);
      pushToast({ title: "Configurazione incompleta", description: message, variant: "error" });
      return false;
    }

    setStepError(null);
    return true;
  };

  const completeStep = () => {
    if (!validateCurrentStep()) return;

    setState((prev) => {
      const next = getNextStep(prev.currentStep);
      const completedSteps = prev.completedSteps.includes(prev.currentStep)
        ? prev.completedSteps
        : [...prev.completedSteps, prev.currentStep];
      return {
        ...prev,
        completedSteps,
        skippedSteps: prev.skippedSteps.filter((step) => step !== prev.currentStep),
        currentStep: next ?? prev.currentStep,
        lastUpdatedAt: new Date().toISOString(),
      };
    });

    pushToast({
      title: state.currentStep === "review_launch" ? "Onboarding completato" : `${currentStepConfig.title} completato`,
      variant: "success",
    });
  };

  const skipStep = () => {
    setState((prev) => {
      const next = getNextStep(prev.currentStep);
      const skippedSteps = prev.skippedSteps.includes(prev.currentStep)
        ? prev.skippedSteps
        : [...prev.skippedSteps, prev.currentStep];
      return {
        ...prev,
        skippedSteps,
        currentStep: next ?? prev.currentStep,
        lastUpdatedAt: new Date().toISOString(),
      };
    });
    setStepError(null);
    pushToast({ title: `${currentStepConfig.title} rimandato`, variant: "info" });
  };

  const goBack = () => {
    const prev = getPreviousStep(state.currentStep);
    if (prev) goToStep(prev);
  };

  const applyDefaults = () => {
    setState((prev) => ({
      ...prev,
      propertyData: { ...ROMAGNA_DEFAULTS, ...prev.propertyData },
      lastUpdatedAt: new Date().toISOString(),
    }));
    pushToast({ title: "Defaults Romagna applicati", variant: "success" });
  };

  const importAirbnb = async () => {
    if (!importUrl) {
      setStepError("Inserisci un URL Airbnb valido per importare i dati.");
      return;
    }

    setImportLoading(true);
    setStepError(null);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "import_airbnb", url: importUrl }),
      });
      const payload = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(payload?.error ?? "Import non riuscito.");
      }

      const data = payload as PropertyImportData;
      setState((prev) => ({
        ...prev,
        propertyData: { ...prev.propertyData, ...data },
        lastUpdatedAt: new Date().toISOString(),
      }));
      pushToast({ title: "Dati importati da Airbnb", variant: "success" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Import non riuscito.";
      setStepError(message);
      pushToast({ title: "Import non riuscito", description: message, variant: "error" });
    } finally {
      setImportLoading(false);
    }
  };

  const updateProperty = (field: string, value: string | number) => {
    setStepError(null);
    setState((prev) => ({
      ...prev,
      propertyData: { ...prev.propertyData, [field]: value },
      lastUpdatedAt: new Date().toISOString(),
    }));
    // Clear field error on change
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validatePropertyField = (field: string) => {
    const data = state.propertyData;
    let error: string | undefined;
    switch (field) {
      case "name":
        if (!data.name || !data.name.trim()) error = "Il nome proprietà è obbligatorio.";
        else if (data.name.trim().length < 2) error = "Il nome deve avere almeno 2 caratteri.";
        break;
      case "address":
        if (!data.address || !data.address.trim()) error = "L'indirizzo è obbligatorio.";
        else if (data.address.trim().length < 5) error = "L'indirizzo deve avere almeno 5 caratteri.";
        break;
      case "city":
        if (!data.city || !data.city.trim()) error = "La città è obbligatoria.";
        break;
      case "nightlyRate":
        if (!data.nightlyRate || data.nightlyRate <= 0) error = "Inserisci una tariffa valida.";
        break;
    }
    setFieldErrors((prev) => {
      if (error) return { ...prev, [field]: error };
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900">🏠 Configura Ospite Facile</h1>
          <p className="mt-2 text-gray-600">Prepara la tua prima proprietà con un percorso guidato, senza saltare i passaggi critici.</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-sm text-gray-500">
            <span>⏱ ~{timeRemaining} min rimanenti</span>
            <span>📊 {completion}% completato</span>
            <span>🧭 Passo {currentIndex + 1} di {ONBOARDING_STEPS.length}</span>
          </div>
        </div>

        <div className="mb-8 rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">Progressione setup</p>
              <p className="mt-1 text-sm text-slate-500">Completa prima i passaggi obbligatori, poi rifinisci le automazioni opzionali.</p>
            </div>
            {nextStep ? <p className="text-sm text-slate-500">Prossimo suggerito: <span className="font-medium text-slate-800">{ONBOARDING_STEPS.find((step) => step.id === nextStep)?.title}</span></p> : null}
          </div>
          <div className="mt-5 flex items-center justify-between gap-2 overflow-x-auto pb-2">
            {ONBOARDING_STEPS.map((step, index) => {
              const isCompleted = state.completedSteps.includes(step.id);
              const isSkipped = state.skippedSteps.includes(step.id);
              const isCurrent = step.id === state.currentStep;

              return (
                <button
                  key={step.id}
                  onClick={() => goToStep(step.id)}
                  className={`flex min-w-[88px] flex-col items-center gap-2 rounded-2xl px-2 py-1 transition ${
                    isCurrent ? "text-indigo-600" : isCompleted ? "text-emerald-600" : isSkipped ? "text-slate-400" : "text-slate-300"
                  }`}
                >
                  <span className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm ${
                    isCurrent ? "border-indigo-600 bg-indigo-50" : isCompleted ? "border-emerald-500 bg-emerald-50" : "border-gray-200 bg-white"
                  }`}>
                    {isCompleted ? "✓" : isSkipped ? "—" : index + 1}
                  </span>
                  <span className="text-center text-xs">{step.title}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 h-2 rounded-full bg-gray-200">
            <div className="h-2 rounded-full bg-indigo-600 transition-all duration-300" style={{ width: `${completion}%` }} />
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="rounded-3xl border bg-white p-8 shadow-sm">
            <div className="mb-6 flex items-center gap-3">
              <span className="text-3xl">{currentStepConfig.icon}</span>
              <div>
                <h2 className="text-xl font-bold text-gray-900">{currentStepConfig.title}</h2>
                <p className="text-sm text-gray-500">{currentStepConfig.description}</p>
              </div>
            </div>

            {stepError ? <div className="mb-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{stepError}</div> : null}

            {state.currentStep === "welcome" && (
              <div className="space-y-4">
                <p className="text-gray-700">
                  Benvenuto su <strong>Ospite Facile</strong>. In pochi passaggi configurerai proprietà, compliance e messaggi automatici per partire con basi solide.
                </p>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {[
                    { icon: "📋", title: "Compliance automatica", desc: "Alloggiati Web, tassa di soggiorno e ISTAT già strutturati." },
                    { icon: "📅", title: "Calendario unificato", desc: "Sincronizza Airbnb, Booking.com e prenotazioni dirette." },
                    { icon: "💬", title: "Comunicazioni", desc: "Attiva i messaggi chiave di pre-arrivo e post-soggiorno." },
                  ].map((item) => (
                    <div key={item.title} className="rounded-2xl bg-gray-50 p-4">
                      <span className="text-2xl">{item.icon}</span>
                      <h3 className="mt-2 font-medium text-slate-900">{item.title}</h3>
                      <p className="text-sm text-gray-500">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {state.currentStep === "property_details" && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
                  <h3 className="mb-3 font-medium text-blue-900">📥 Importa da Airbnb</h3>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <FormField
                      label="URL annuncio Airbnb"
                      type="url"
                      value={importUrl}
                      onChange={(event) => setImportUrl(event.target.value)}
                      placeholder="https://www.airbnb.it/rooms/12345678"
                      className="flex-1"
                    />
                    <button
                      type="button"
                      onClick={importAirbnb}
                      disabled={importLoading}
                      className="self-end rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                    >
                      {importLoading ? "Importo..." : "Importa"}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={applyDefaults}
                  className="rounded-full bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100"
                >
                  ⚡ Applica defaults per la Romagna
                </button>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <FormField
                    label="Nome proprietà"
                    value={state.propertyData.name ?? ""}
                    onChange={(event) => updateProperty("name", event.target.value)}
                    onBlur={() => validatePropertyField("name")}
                    error={fieldErrors.name}
                    placeholder="Es. Appartamento Centro Storico"
                    required
                  />
                  <FormField
                    label="Indirizzo"
                    value={state.propertyData.address ?? ""}
                    onChange={(event) => updateProperty("address", event.target.value)}
                    onBlur={() => validatePropertyField("address")}
                    error={fieldErrors.address}
                    placeholder="Via delle Torri 18, Forlì"
                    required
                  />
                  <FormField
                    label="Città"
                    value={state.propertyData.city ?? ""}
                    onChange={(event) => updateProperty("city", event.target.value)}
                    onBlur={() => validatePropertyField("city")}
                    error={fieldErrors.city}
                    placeholder="Forlì"
                    required
                  />
                  <FormField
                    label="Tariffa/notte (€)"
                    type="number"
                    value={state.propertyData.nightlyRate ?? ""}
                    onChange={(event) => updateProperty("nightlyRate", Number(event.target.value) || 0)}
                    onBlur={() => validatePropertyField("nightlyRate")}
                    error={fieldErrors.nightlyRate}
                    placeholder="85"
                    required
                  />
                </div>
              </div>
            )}

            {state.currentStep === "ical_setup" && (
              <div className="space-y-4">
                <p className="text-gray-700">Collega i tuoi calendari per sincronizzare automaticamente le prenotazioni.</p>
                <div className="space-y-3">
                  {["Airbnb", "Booking.com", "Vrbo"].map((channel) => (
                    <div key={channel} className="flex flex-col gap-3 rounded-2xl bg-gray-50 p-4 sm:flex-row sm:items-center">
                      <span className="w-28 text-sm font-medium text-slate-700">{channel}</span>
                      <input
                        type="url"
                        placeholder={`URL feed iCal ${channel}`}
                        className="flex-1 rounded-2xl border border-slate-200 px-4 py-3 text-sm"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {state.currentStep === "tax_config" && (
              <div className="space-y-4">
                <p className="text-gray-700">Configura la tassa di soggiorno del comune per la prima proprietà.</p>
                <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-4">
                  <p className="text-sm text-yellow-800">
                    💡 Regola suggerita per {state.propertyData.city ?? "Forlì"}: €{state.propertyData.city === "Cesena" ? "2.50" : "2.00"}/persona/notte.
                  </p>
                </div>
              </div>
            )}

            {state.currentStep === "cleaning_team" && (
              <div className="space-y-4">
                <p className="text-gray-700">Importa prenotazioni esistenti da CSV Airbnb per partire subito con dati reali.</p>
                <div className="rounded-2xl bg-gray-50 p-4 text-sm text-gray-600">
                  L&apos;import CSV è disponibile via API e può essere eseguito anche più tardi dal dashboard, creando automaticamente le proprietà mancanti e associando le prenotazioni importate.
                </div>
              </div>
            )}

            {state.currentStep === "communication_templates" && (
              <div className="space-y-4">
                <p className="text-gray-700">Scegli i modelli di messaggio da inviare automaticamente.</p>
                <div className="space-y-2">
                  {["Conferma prenotazione", "Pre-arrivo (48h)", "Giorno del check-in", "Richiesta recensione"].map((template) => (
                    <label key={template} className="flex cursor-pointer items-center gap-3 rounded-2xl bg-gray-50 p-4">
                      <input type="checkbox" defaultChecked className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                      <span className="text-sm text-slate-700">{template}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {state.currentStep === "compliance_checklist" && (
              <div className="space-y-4">
                <p className="text-gray-700">Verifica che la tua proprietà soddisfi i requisiti normativi minimi.</p>
                <div className="space-y-2">
                  {[
                    "Codice CIN registrato",
                    "Credenziali Alloggiati Web configurate",
                    "Tassa di soggiorno registrata presso il comune",
                    "Estintore e kit primo soccorso",
                    "Rilevatore di fumo installato",
                  ].map((item) => (
                    <label key={item} className="flex cursor-pointer items-center gap-3 rounded-2xl bg-gray-50 p-4">
                      <input type="checkbox" className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                      <span className="text-sm text-slate-700">{item}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {state.currentStep === "review_launch" && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
                  <span className="text-4xl">🎉</span>
                  <h3 className="mt-2 text-xl font-bold text-green-800">Tutto pronto!</h3>
                  <p className="mt-1 text-green-700">
                    La tua proprietà {state.propertyData.name ? `"${state.propertyData.name}"` : ""} è pronta per entrare nel dashboard operativo.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="rounded-2xl bg-gray-50 p-4">
                    <span className="text-gray-500">Passaggi completati</span>
                    <p className="text-lg font-bold">{state.completedSteps.length}/{ONBOARDING_STEPS.length}</p>
                  </div>
                  <div className="rounded-2xl bg-gray-50 p-4">
                    <span className="text-gray-500">Passaggi rimandati</span>
                    <p className="text-lg font-bold">{state.skippedSteps.length}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-8 flex items-center justify-between border-t pt-6">
              <button
                type="button"
                onClick={goBack}
                disabled={currentIndex === 0}
                className="px-4 py-2 text-sm text-gray-600 transition hover:text-gray-800 disabled:opacity-30"
              >
                ← Indietro
              </button>
              <div className="flex gap-2">
                {!currentStepConfig.required && state.currentStep !== "review_launch" ? (
                  <button
                    type="button"
                    onClick={skipStep}
                    className="px-4 py-2 text-sm text-gray-500 transition hover:text-gray-700"
                  >
                    Salta
                  </button>
                ) : null}
                {state.currentStep === "review_launch" ? (
                  <a
                    href="/dashboard"
                    className="rounded-2xl bg-green-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-green-700"
                  >
                    Vai alla Dashboard →
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={completeStep}
                    className="rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-indigo-700"
                  >
                    Continua →
                  </button>
                )}
              </div>
            </div>
          </div>

          <aside className="space-y-4">
            <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">Guida del passo</p>
              <h3 className="mt-3 text-lg font-semibold text-slate-900">{guidance.title}</h3>
              <ul className="mt-4 space-y-3 text-sm text-slate-600">
                {guidance.bullets.map((bullet) => (
                  <li key={bullet} className="flex gap-3">
                    <span className="mt-1 text-indigo-500">•</span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-3xl border border-emerald-100 bg-emerald-50/70 p-6 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">Prossime azioni</p>
              <div className="mt-4 space-y-3 text-sm text-slate-700">
                <div className="rounded-2xl bg-white/80 p-4">
                  <p className="font-medium">Passi completati</p>
                  <p className="mt-1 text-slate-500">{state.completedSteps.length} completati, {state.skippedSteps.length} rimandati.</p>
                </div>
                <div className="rounded-2xl bg-white/80 p-4">
                  <p className="font-medium">Obiettivo finale</p>
                  <p className="mt-1 text-slate-500">Entrare nel dashboard con proprietà, fiscalità e checklist normativa impostate.</p>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
