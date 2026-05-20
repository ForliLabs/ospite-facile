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
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  House,
  MessageCircleMore,
  Rocket,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";

const STEP_GUIDANCE: Record<OnboardingStep, { title: string; bullets: string[] }> = {
  welcome: {
    title: "Come funziona il setup",
    bullets: [
      "Salviamo la bozza solo quando scegli Salva bozza o Continua.",
      "I passaggi completati vengono scritti subito nel backend onboarding.",
      "Puoi riprendere dallo stesso punto senza ricominciare da zero.",
    ],
  },
  property_details: {
    title: "Dati minimi richiesti",
    bullets: [
      "Nome, indirizzo e città servono per creare la proprietà iniziale.",
      "Puoi importare da Airbnb o partire dai default Romagna.",
      "La bozza locale resta modificabile finché non confermi il passaggio.",
    ],
  },
  ical_setup: {
    title: "Collegamento canali",
    bullets: [
      "Aggiungi almeno un feed iCal se vuoi completare il passaggio.",
      "Se non hai ancora calendari esterni puoi salvarlo e riprenderlo più tardi.",
      "Il backend crea o aggiorna i feed in modo persistente.",
    ],
  },
  tax_config: {
    title: "Regola fiscale iniziale",
    bullets: [
      "La configurazione viene salvata sul comune della proprietà principale.",
      "Puoi correggere tariffa, notti massime ed esenzioni bambini prima del lancio.",
      "Il riepilogo finale usa questi dati come fonte di verità.",
    ],
  },
  cleaning_team: {
    title: "Import storico opzionale",
    bullets: [
      "Incolla un CSV Airbnb per popolare prenotazioni storiche.",
      "Se non sei in migrazione puoi saltare questo passaggio.",
      "La bozza del CSV resta disponibile finché non decidi di importarlo.",
    ],
  },
  communication_templates: {
    title: "Automazioni attive al lancio",
    bullets: [
      "Scegli solo i template che vuoi attivare subito per il tuo account.",
      "Le preferenze vengono salvate nel backend onboarding.",
      "Il lancio finale rispetta la selezione effettuata qui.",
    ],
  },
  compliance_checklist: {
    title: "Checklist normativa",
    bullets: [
      "CIN, stato ISTAT e checklist vengono salvati sulla prima proprietà.",
      "Le voci marcate completate diventano la base del cockpit compliance.",
      "Puoi usare Salva bozza se ti manca ancora qualche dato ufficiale.",
    ],
  },
  review_launch: {
    title: "Lancio controllato",
    bullets: [
      "Il lancio finale attiva l'automazione iniziale solo dopo i passaggi obbligatori.",
      "Mostriamo chiaramente cosa è salvato, cosa è rimandato e cosa manca.",
      "Quando attivi il setup entri subito nel dashboard operativo.",
    ],
  },
};

const PLAN_OPTIONS = [
  { value: "starter", label: "Starter" },
  { value: "host", label: "Host" },
  { value: "professional", label: "Professional" },
  { value: "agency", label: "Agency" },
];

const AUTOMATION_OPTIONS = [
  {
    trigger: "booking_confirmed",
    label: "Conferma prenotazione",
    description: "Invio immediato dopo la conferma della prenotazione.",
  },
  {
    trigger: "pre_arrival_48h",
    label: "Pre-arrivo 48h",
    description: "Promemoria automatico con istruzioni nei due giorni precedenti l'arrivo.",
  },
  {
    trigger: "check_in_day",
    label: "Giorno del check-in",
    description: "Messaggio operativo per accesso e benvenuto.",
  },
  {
    trigger: "mid_stay",
    label: "Metà soggiorno",
    description: "Follow-up per raccogliere richieste o problemi durante la permanenza.",
  },
  {
    trigger: "checkout_reminder",
    label: "Promemoria checkout",
    description: "Messaggio con orario di uscita e ultime istruzioni.",
  },
  {
    trigger: "review_request",
    label: "Richiesta recensione",
    description: "Messaggio post-soggiorno per stimolare il feedback.",
  },
] as const;

const DEFAULT_COMPLIANCE_ITEMS = [
  "Codice CIN registrato",
  "Credenziali Alloggiati Web configurate",
  "Tassa di soggiorno registrata presso il comune",
  "Estintore e kit primo soccorso",
  "Rilevatore di fumo installato",
] as const;

interface OnboardingDraftData {
  welcome?: {
    name?: string;
    planTier?: string;
  };
  property_details?: Partial<PropertyImportData>;
  ical_setup?: {
    feeds?: Array<{ channel: string; feedUrl: string }>;
  };
  tax_config?: {
    municipality?: string;
    province?: string;
    ratePerPerson?: number;
    maxNights?: number;
    childExemptAge?: number;
  };
  communication_templates?: {
    selectedTriggers?: string[];
  };
  compliance_checklist?: {
    cinCode?: string;
    cinStatus?: string;
    istatStatus?: string;
    checklist?: Array<{ label: string; completed: boolean }>;
  };
  cleaning_team?: {
    csvContent?: string;
  };
}

interface OnboardingProgressResponse extends OnboardingState {
  isComplete: boolean;
  meta: {
    propertyCount: number;
    bookingCount: number;
    icalFeedCount: number;
    templateCount: number;
    complianceCount: number;
    hasActivation: boolean;
    hostName: string;
    planTier: string;
    lastSavedAt?: string;
    launchedAt?: string;
  };
  resume: {
    available: boolean;
    currentStep: OnboardingStep;
    updatedAt?: string;
    launchedAt?: string;
    draftData: OnboardingDraftData;
  };
}

interface OnboardingBootstrapResponse {
  progress: OnboardingProgressResponse;
  complete: boolean;
}

function formatSavedAt(value?: string) {
  if (!value) return "Non ancora salvato";

  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function readFileAsText(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error(`Impossibile leggere ${file.name}`));
    reader.readAsText(file);
  });
}

function getSavedFeedUrl(draft: OnboardingDraftData, channel: string) {
  return draft.ical_setup?.feeds?.find((feed) => feed.channel === channel)?.feedUrl ?? "";
}

function mergeChecklistDraft(items?: Array<{ label: string; completed: boolean }>) {
  const base = DEFAULT_COMPLIANCE_ITEMS.map((label) => ({
    label,
    completed: items?.find((entry) => entry.label === label)?.completed ?? false,
  }));
  const extras = (items ?? []).filter(
    (entry) => !DEFAULT_COMPLIANCE_ITEMS.includes(entry.label as (typeof DEFAULT_COMPLIANCE_ITEMS)[number])
  );
  return [...base, ...extras];
}

export default function OnboardingPage() {
  const [state, setState] = useState<OnboardingState>(createOnboardingState());
  const [progress, setProgress] = useState<OnboardingProgressResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const [importUrl, setImportUrl] = useState("");
  const [stepError, setStepError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [profileForm, setProfileForm] = useState({ name: "", planTier: "starter" });
  const [icalForm, setIcalForm] = useState({ airbnbUrl: "", bookingUrl: "", vrboUrl: "" });
  const [taxForm, setTaxForm] = useState({
    municipality: "Forlì",
    province: "FC",
    ratePerPerson: "2",
    maxNights: "7",
    childExemptAge: "14",
  });
  const [selectedTriggers, setSelectedTriggers] = useState<string[]>(AUTOMATION_OPTIONS.map((option) => option.trigger));
  const [complianceForm, setComplianceForm] = useState({
    cinCode: "",
    cinStatus: "Registrato",
    istatStatus: "Da inviare",
    checklist: mergeChecklistDraft(),
  });
  const [csvContent, setCsvContent] = useState("");
  const [isDirty, setIsDirty] = useState(false);
  const { pushToast } = useToast();

  useUnsavedChanges(isDirty);

  const currentStepConfig = useMemo(
    () => ONBOARDING_STEPS.find((step) => step.id === state.currentStep) ?? ONBOARDING_STEPS[0],
    [state.currentStep]
  );
  const completion = useMemo(() => getCompletionPercentage(state), [state]);
  const timeRemaining = useMemo(() => getEstimatedTimeRemaining(state), [state]);
  const currentIndex = useMemo(
    () => ONBOARDING_STEPS.findIndex((step) => step.id === state.currentStep),
    [state.currentStep]
  );
  const nextStep = useMemo(() => getNextStep(state.currentStep), [state.currentStep]);
  const guidance = STEP_GUIDANCE[state.currentStep];
  const requiredMissing = useMemo(
    () => ONBOARDING_STEPS.filter((step) => step.required && !state.completedSteps.includes(step.id)).map((step) => step.title),
    [state.completedSteps]
  );

  useEffect(() => {
    void loadOnboarding();
  }, []);

  async function loadOnboarding() {
    setLoading(true);
    setStepError(null);
    try {
      const response = await fetch("/api/onboarding", { cache: "no-store" });
      const payload = (await response.json()) as OnboardingBootstrapResponse | { error?: string };
      if (!response.ok || !("progress" in payload)) {
        throw new Error("error" in payload ? payload.error : "Impossibile caricare l'onboarding.");
      }

      applyProgress(payload.progress);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossibile caricare l'onboarding.";
      setStepError(message);
      pushToast({ title: "Onboarding non disponibile", description: message, variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  function applyProgress(nextProgress: OnboardingProgressResponse) {
    const draft = nextProgress.resume.draftData ?? {};
    setProgress(nextProgress);
    setState({
      currentStep: nextProgress.currentStep,
      completedSteps: nextProgress.completedSteps,
      skippedSteps: nextProgress.skippedSteps,
      propertyData: nextProgress.propertyData,
      startedAt: nextProgress.startedAt,
      lastUpdatedAt: nextProgress.lastUpdatedAt,
    });
    setProfileForm({
      name: draft.welcome?.name ?? nextProgress.meta.hostName ?? "",
      planTier: draft.welcome?.planTier ?? nextProgress.meta.planTier ?? "starter",
    });
    setIcalForm({
      airbnbUrl: getSavedFeedUrl(draft, "Airbnb"),
      bookingUrl: getSavedFeedUrl(draft, "Booking.com"),
      vrboUrl: getSavedFeedUrl(draft, "Vrbo"),
    });
    setTaxForm({
      municipality: draft.tax_config?.municipality ?? nextProgress.propertyData.city ?? String(ROMAGNA_DEFAULTS.city ?? "Forlì"),
      province: draft.tax_config?.province ?? nextProgress.propertyData.province ?? String(ROMAGNA_DEFAULTS.province ?? "FC"),
      ratePerPerson: String(draft.tax_config?.ratePerPerson ?? (nextProgress.propertyData.city === "Cesena" ? 2.5 : 2)),
      maxNights: String(draft.tax_config?.maxNights ?? 7),
      childExemptAge: String(draft.tax_config?.childExemptAge ?? 14),
    });
    setSelectedTriggers(
      draft.communication_templates?.selectedTriggers?.length
        ? draft.communication_templates.selectedTriggers
        : AUTOMATION_OPTIONS.map((option) => option.trigger)
    );
    setComplianceForm({
      cinCode: draft.compliance_checklist?.cinCode ?? "",
      cinStatus: draft.compliance_checklist?.cinStatus ?? "Registrato",
      istatStatus: draft.compliance_checklist?.istatStatus ?? "Da inviare",
      checklist: mergeChecklistDraft(draft.compliance_checklist?.checklist),
    });
    setCsvContent(draft.cleaning_team?.csvContent ?? "");
    setFieldErrors({});
    setIsDirty(false);
  }

  function markDirty() {
    setStepError(null);
    setIsDirty(true);
  }

  function goToStep(step: OnboardingStep) {
    setStepError(null);
    setFieldErrors({});
    setState((prev) => ({ ...prev, currentStep: step }));
  }

  function updateProperty(field: keyof PropertyImportData, value: string | number | string[]) {
    markDirty();
    setState((prev) => ({
      ...prev,
      propertyData: { ...prev.propertyData, [field]: value },
      lastUpdatedAt: new Date().toISOString(),
    }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function validatePropertyField(field: string) {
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
      default:
        break;
    }

    setFieldErrors((prev) => {
      if (error) return { ...prev, [field]: error };
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function toggleTrigger(trigger: string) {
    markDirty();
    setSelectedTriggers((prev) =>
      prev.includes(trigger) ? prev.filter((entry) => entry !== trigger) : [...prev, trigger]
    );
  }

  function updateComplianceChecklist(index: number, completed: boolean) {
    markDirty();
    setComplianceForm((prev) => ({
      ...prev,
      checklist: prev.checklist.map((item, itemIndex) =>
        itemIndex === index ? { ...item, completed } : item
      ),
    }));
  }

  function applyDefaults() {
    markDirty();
    setState((prev) => ({
      ...prev,
      propertyData: { ...ROMAGNA_DEFAULTS, ...prev.propertyData },
      lastUpdatedAt: new Date().toISOString(),
    }));
    pushToast({ title: "Defaults Romagna applicati", variant: "success" });
  }

  async function importAirbnb() {
    if (!importUrl) {
      setStepError("Inserisci un URL Airbnb valido per importare i dati.");
      return;
    }

    setImportLoading(true);
    setStepError(null);
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "import_airbnb", url: importUrl }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Import non riuscito.");
      }

      const data = payload as PropertyImportData;
      markDirty();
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
  }

  async function importCsvFile(files: FileList | null) {
    if (!files?.length) return;

    try {
      const content = await readFileAsText(files[0]);
      markDirty();
      setCsvContent(content);
      pushToast({ title: "CSV pronto", description: `${files[0].name} caricato in bozza.`, variant: "success" });
    } catch (error) {
      pushToast({
        title: "CSV non letto",
        description: error instanceof Error ? error.message : "Riprova con un altro file.",
        variant: "error",
      });
    }
  }

  function buildCurrentPayload(step: OnboardingStep): Record<string, unknown> {
    switch (step) {
      case "welcome":
        return {
          name: profileForm.name,
          planTier: profileForm.planTier,
        };
      case "property_details":
        return {
          propertyData: state.propertyData,
        };
      case "ical_setup":
        return {
          airbnbUrl: icalForm.airbnbUrl,
          bookingUrl: icalForm.bookingUrl,
          vrboUrl: icalForm.vrboUrl,
        };
      case "tax_config":
        return {
          municipality: taxForm.municipality,
          province: taxForm.province,
          ratePerPerson: Number(taxForm.ratePerPerson) || 0,
          maxNights: Number(taxForm.maxNights) || 0,
          childExemptAge: Number(taxForm.childExemptAge) || 0,
        };
      case "communication_templates":
        return {
          selectedTriggers,
        };
      case "compliance_checklist":
        return {
          cinCode: complianceForm.cinCode,
          cinStatus: complianceForm.cinStatus,
          istatStatus: complianceForm.istatStatus,
          checklist: complianceForm.checklist,
        };
      case "cleaning_team":
        return {
          csvContent,
        };
      case "review_launch":
        return {};
      default:
        return {};
    }
  }

  function validateCurrentStep() {
    if (state.currentStep === "welcome" && !profileForm.name.trim()) {
      const message = "Inserisci il nome host prima di continuare.";
      setStepError(message);
      pushToast({ title: "Profilo incompleto", description: message, variant: "error" });
      return false;
    }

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

    if (state.currentStep === "ical_setup") {
      const hasFeed = [icalForm.airbnbUrl, icalForm.bookingUrl, icalForm.vrboUrl].some((value) => value.trim().length > 0);
      if (!hasFeed) {
        const message = "Aggiungi almeno un feed iCal oppure usa Salta per rimandare il passaggio.";
        setStepError(message);
        pushToast({ title: "Feed mancanti", description: message, variant: "error" });
        return false;
      }
    }

    if (state.currentStep === "tax_config") {
      if (!taxForm.municipality.trim() || !taxForm.province.trim() || (Number(taxForm.ratePerPerson) || 0) <= 0) {
        const message = "Completa comune, provincia e tariffa per salvare la regola fiscale.";
        setStepError(message);
        pushToast({ title: "Regola fiscale incompleta", description: message, variant: "error" });
        return false;
      }
    }

    if (state.currentStep === "communication_templates" && selectedTriggers.length === 0) {
      const message = "Seleziona almeno un'automazione oppure salta il passaggio.";
      setStepError(message);
      pushToast({ title: "Automazioni mancanti", description: message, variant: "error" });
      return false;
    }

    if (state.currentStep === "cleaning_team" && !csvContent.trim()) {
      const message = "Incolla un CSV Airbnb oppure salta il passaggio opzionale.";
      setStepError(message);
      pushToast({ title: "CSV mancante", description: message, variant: "error" });
      return false;
    }

    setStepError(null);
    return true;
  }

  async function persistStep(action?: "save_draft" | "skip_step") {
    const step = state.currentStep;
    const resumeStep = action === "skip_step" ? getNextStep(step) ?? step : action === "save_draft" ? step : getNextStep(step) ?? step;
    const skippedSteps = action === "skip_step"
      ? Array.from(new Set([...state.skippedSteps, step]))
      : state.skippedSteps.filter((entry) => entry !== step);

    if (!action && !validateCurrentStep()) {
      return false;
    }

    setSaving(true);
    setStepError(null);
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          step,
          resumeStep,
          skippedSteps,
          data: buildCurrentPayload(step),
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.progress) {
        throw new Error(payload?.error ?? "Salvataggio non riuscito.");
      }

      applyProgress(payload.progress as OnboardingProgressResponse);
      pushToast({
        title: action === "save_draft"
          ? "Bozza salvata"
          : action === "skip_step"
            ? `${currentStepConfig.title} rimandato`
            : `${currentStepConfig.title} salvato`,
        description:
          action === "save_draft"
            ? "Puoi uscire e riprendere da qui in qualsiasi momento."
            : undefined,
        variant: action === "skip_step" ? "info" : "success",
      });
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Salvataggio non riuscito.";
      setStepError(message);
      pushToast({ title: "Operazione non riuscita", description: message, variant: "error" });
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function launchOnboarding() {
    if (requiredMissing.length > 0) {
      const message = `Completa prima i passaggi obbligatori: ${requiredMissing.join(", ")}.`;
      setStepError(message);
      pushToast({ title: "Lancio bloccato", description: message, variant: "error" });
      return;
    }

    setLaunching(true);
    setStepError(null);
    try {
      const response = await fetch("/api/onboarding", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skippedSteps: state.skippedSteps }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.progress) {
        throw new Error(payload?.error ?? "Attivazione non riuscita.");
      }

      applyProgress(payload.progress as OnboardingProgressResponse);
      pushToast({ title: "Onboarding attivato", description: "Stiamo aprendo il dashboard operativo.", variant: "success" });
      window.location.assign("/dashboard");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Attivazione non riuscita.";
      setStepError(message);
      pushToast({ title: "Attivazione non riuscita", description: message, variant: "error" });
    } finally {
      setLaunching(false);
    }
  }

  const lastSavedAt = progress?.meta.lastSavedAt ?? progress?.resume.updatedAt;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white">
        <div className="mx-auto max-w-5xl px-4 py-10">
          <section className="rounded-3xl border border-indigo-100 bg-white p-8 shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">Onboarding persistente</p>
            <h1 className="mt-3 text-3xl font-bold text-slate-900">Stiamo recuperando il tuo setup</h1>
            <p className="mt-3 text-sm text-slate-500">Carichiamo lo stato salvato, i passaggi completati e l'ultima bozza disponibile.</p>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <section className="rounded-3xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-6 text-white shadow-lg shadow-indigo-200">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">Onboarding host</p>
              <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Configura Ospite Facile senza perdere il lavoro già fatto</h1>
              <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
                Salvataggi espliciti su backend, resume realistico e lancio finale collegato all&apos;engine onboarding.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-white/10 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-indigo-100">Completamento</p>
                <p className="mt-2 text-2xl font-bold">{completion}%</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-indigo-100">Tempo rimanente</p>
                <p className="mt-2 text-2xl font-bold">~{timeRemaining} min</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-indigo-100">Ultimo salvataggio</p>
                <p className="mt-2 text-sm font-semibold">{formatSavedAt(lastSavedAt)}</p>
              </div>
            </div>
          </div>
        </section>

        {progress?.resume.available ? (
          <section className="mt-6 rounded-3xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">Ripresa setup</p>
                <h2 className="mt-2 text-lg font-semibold text-slate-900">
                  Stato reale salvato: riprendi da “{ONBOARDING_STEPS.find((step) => step.id === progress.currentStep)?.title ?? currentStepConfig.title}”
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {progress.meta.hasActivation
                    ? "L'onboarding risulta già attivato: puoi rivedere i dati oppure entrare direttamente nel dashboard."
                    : `Bozza aggiornata ${formatSavedAt(lastSavedAt)} · ${state.completedSteps.length} passaggi completati · ${state.skippedSteps.length} rimandati.`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => goToStep(progress.currentStep)}
                  className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
                >
                  Riprendi ora
                </button>
                {progress.meta.hasActivation ? (
                  <a
                    href="/dashboard"
                    className="rounded-full border border-emerald-200 bg-white px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
                  >
                    Vai al dashboard
                  </a>
                ) : null}
              </div>
            </div>
          </section>
        ) : null}

        <section className="mt-6 rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">Progressione setup</p>
              <p className="mt-1 text-sm text-slate-500">
                Ogni passaggio completato salva dati reali nel backend. Le modifiche in bozza restano locali finché non scegli Salva bozza o Continua.
              </p>
            </div>
            {nextStep ? (
              <p className="text-sm text-slate-500">
                Prossimo suggerito: <span className="font-medium text-slate-800">{ONBOARDING_STEPS.find((step) => step.id === nextStep)?.title}</span>
              </p>
            ) : null}
          </div>
          <div className="mt-5 flex items-center justify-between gap-2 overflow-x-auto pb-2">
            {ONBOARDING_STEPS.map((step, index) => {
              const isCompleted = state.completedSteps.includes(step.id);
              const isSkipped = state.skippedSteps.includes(step.id);
              const isCurrent = step.id === state.currentStep;

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => goToStep(step.id)}
                  className={`flex min-w-[92px] flex-col items-center gap-2 rounded-2xl px-2 py-1 transition ${
                    isCurrent ? "text-indigo-600" : isCompleted ? "text-emerald-600" : isSkipped ? "text-slate-400" : "text-slate-300"
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm ${
                      isCurrent ? "border-indigo-600 bg-indigo-50" : isCompleted ? "border-emerald-500 bg-emerald-50" : "border-gray-200 bg-white"
                    }`}
                  >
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
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="mb-6 flex items-center gap-3">
              <span className="text-3xl">{currentStepConfig.icon}</span>
              <div>
                <h2 className="text-xl font-bold text-gray-900">{currentStepConfig.title}</h2>
                <p className="text-sm text-gray-500">{currentStepConfig.description}</p>
              </div>
            </div>

            {stepError ? (
              <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {stepError}
              </div>
            ) : null}

            {state.currentStep === "welcome" ? (
              <div className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    label="Nome host"
                    value={profileForm.name}
                    onChange={(event) => {
                      markDirty();
                      setProfileForm((prev) => ({ ...prev, name: event.target.value }));
                    }}
                    placeholder="Es. Jose David"
                    required
                  />
                  <FormField
                    label="Piano iniziale"
                    type="select"
                    value={profileForm.planTier}
                    onChange={(event) => {
                      markDirty();
                      setProfileForm((prev) => ({ ...prev, planTier: event.target.value }));
                    }}
                    options={PLAN_OPTIONS}
                  />
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                  {[
                    {
                      icon: <Workflow className="h-5 w-5 text-indigo-600" />,
                      title: "Setup guidato",
                      description: "Procedi step-by-step sapendo sempre cosa è davvero salvato.",
                    },
                    {
                      icon: <Sparkles className="h-5 w-5 text-indigo-600" />,
                      title: "Automazioni coerenti",
                      description: "Messaggi e attivazioni iniziali vengono allineati al lancio finale.",
                    },
                    {
                      icon: <House className="h-5 w-5 text-indigo-600" />,
                      title: "Proprietà pronta",
                      description: "Arrivi nel dashboard con proprietà, fiscalità e compliance già impostate.",
                    },
                  ].map((item) => (
                    <article key={item.title} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100">{item.icon}</div>
                      <h3 className="mt-3 font-semibold text-slate-900">{item.title}</h3>
                      <p className="mt-1 text-sm text-slate-500">{item.description}</p>
                    </article>
                  ))}
                </div>
              </div>
            ) : null}

            {state.currentStep === "property_details" ? (
              <div className="space-y-5">
                <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
                  <h3 className="mb-3 font-medium text-blue-900">Import rapido da Airbnb</h3>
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
                      onClick={() => void importAirbnb()}
                      disabled={importLoading}
                      className="self-end rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {importLoading ? "Importo…" : "Importa dati"}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={applyDefaults}
                  className="rounded-full bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100"
                >
                  Applica defaults Romagna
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
                    label="Provincia"
                    value={state.propertyData.province ?? ""}
                    onChange={(event) => updateProperty("province", event.target.value.toUpperCase())}
                    placeholder="FC"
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
                  <FormField
                    label="Fee pulizia (€)"
                    type="number"
                    value={state.propertyData.cleaningFee ?? ""}
                    onChange={(event) => updateProperty("cleaningFee", Number(event.target.value) || 0)}
                    placeholder="35"
                  />
                </div>
              </div>
            ) : null}

            {state.currentStep === "ical_setup" ? (
              <div className="space-y-4">
                <p className="text-gray-700">Collega i feed iCal dei canali che vuoi sincronizzare fin da subito.</p>
                <div className="grid gap-4">
                  <FormField
                    label="Feed Airbnb"
                    type="url"
                    value={icalForm.airbnbUrl}
                    onChange={(event) => {
                      markDirty();
                      setIcalForm((prev) => ({ ...prev, airbnbUrl: event.target.value }));
                    }}
                    placeholder="https://www.airbnb.it/calendar/ical/..."
                  />
                  <FormField
                    label="Feed Booking.com"
                    type="url"
                    value={icalForm.bookingUrl}
                    onChange={(event) => {
                      markDirty();
                      setIcalForm((prev) => ({ ...prev, bookingUrl: event.target.value }));
                    }}
                    placeholder="https://admin.booking.com/hotel/hoteladmin/ical.html?..."
                  />
                  <FormField
                    label="Feed Vrbo / altro canale"
                    type="url"
                    value={icalForm.vrboUrl}
                    onChange={(event) => {
                      markDirty();
                      setIcalForm((prev) => ({ ...prev, vrboUrl: event.target.value }));
                    }}
                    placeholder="https://example.com/export.ics"
                  />
                </div>
              </div>
            ) : null}

            {state.currentStep === "tax_config" ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
                  Regola suggerita per {taxForm.municipality || state.propertyData.city || "Forlì"}: €
                  {Number(taxForm.ratePerPerson || 0).toFixed(2)}/persona/notte.
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    label="Comune"
                    value={taxForm.municipality}
                    onChange={(event) => {
                      markDirty();
                      setTaxForm((prev) => ({ ...prev, municipality: event.target.value }));
                    }}
                    required
                  />
                  <FormField
                    label="Provincia"
                    value={taxForm.province}
                    onChange={(event) => {
                      markDirty();
                      setTaxForm((prev) => ({ ...prev, province: event.target.value.toUpperCase() }));
                    }}
                    required
                  />
                  <FormField
                    label="Tariffa per persona (€)"
                    type="number"
                    value={taxForm.ratePerPerson}
                    onChange={(event) => {
                      markDirty();
                      setTaxForm((prev) => ({ ...prev, ratePerPerson: event.target.value }));
                    }}
                    required
                  />
                  <FormField
                    label="Notti massime tassabili"
                    type="number"
                    value={taxForm.maxNights}
                    onChange={(event) => {
                      markDirty();
                      setTaxForm((prev) => ({ ...prev, maxNights: event.target.value }));
                    }}
                  />
                  <FormField
                    label="Età esenzione bambini"
                    type="number"
                    value={taxForm.childExemptAge}
                    onChange={(event) => {
                      markDirty();
                      setTaxForm((prev) => ({ ...prev, childExemptAge: event.target.value }));
                    }}
                  />
                </div>
              </div>
            ) : null}

            {state.currentStep === "communication_templates" ? (
              <div className="space-y-4">
                <p className="text-gray-700">Seleziona i messaggi da attivare al lancio. Le preferenze vengono salvate sul tuo account.</p>
                <div className="space-y-3">
                  {AUTOMATION_OPTIONS.map((option) => {
                    const isSelected = selectedTriggers.includes(option.trigger);
                    return (
                      <label key={option.trigger} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleTrigger(option.trigger)}
                          className="mt-1 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{option.label}</p>
                          <p className="mt-1 text-xs text-slate-500">{option.description}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {state.currentStep === "compliance_checklist" ? (
              <div className="space-y-5">
                <div className="grid gap-4 md:grid-cols-3">
                  <FormField
                    label="Codice CIN"
                    value={complianceForm.cinCode}
                    onChange={(event) => {
                      markDirty();
                      setComplianceForm((prev) => ({ ...prev, cinCode: event.target.value.toUpperCase() }));
                    }}
                    placeholder="ITFCAUTO123456"
                  />
                  <FormField
                    label="Stato CIN"
                    type="select"
                    value={complianceForm.cinStatus}
                    onChange={(event) => {
                      markDirty();
                      setComplianceForm((prev) => ({ ...prev, cinStatus: event.target.value }));
                    }}
                    options={[
                      { value: "Registrato", label: "Registrato" },
                      { value: "In verifica", label: "In verifica" },
                      { value: "Da richiedere", label: "Da richiedere" },
                    ]}
                  />
                  <FormField
                    label="Stato ISTAT"
                    type="select"
                    value={complianceForm.istatStatus}
                    onChange={(event) => {
                      markDirty();
                      setComplianceForm((prev) => ({ ...prev, istatStatus: event.target.value }));
                    }}
                    options={[
                      { value: "Da inviare", label: "Da inviare" },
                      { value: "Configurato", label: "Configurato" },
                      { value: "In verifica", label: "In verifica" },
                    ]}
                  />
                </div>
                <div className="space-y-2">
                  {complianceForm.checklist.map((item, index) => (
                    <label key={`${item.label}-${index}`} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={(event) => updateComplianceChecklist(index, event.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="text-sm text-slate-700">{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            ) : null}

            {state.currentStep === "cleaning_team" ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-900">Carica CSV Airbnb</p>
                  <p className="mt-1 text-xs text-slate-500">Puoi trascinare un file CSV nel passaggio successivo del dashboard oppure incollarlo qui per completare subito l'import.</p>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(event) => void importCsvFile(event.target.files)}
                    className="mt-3 block w-full text-sm text-slate-600 file:mr-3 file:rounded-full file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                  />
                </div>
                <FormField
                  label="Contenuto CSV"
                  type="textarea"
                  rows={10}
                  value={csvContent}
                  onChange={(event) => {
                    markDirty();
                    setCsvContent(event.target.value);
                  }}
                  placeholder="Incolla qui il CSV esportato da Airbnb se vuoi importarlo ora."
                />
              </div>
            ) : null}

            {state.currentStep === "review_launch" ? (
              <div className="space-y-5">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
                  <div className="flex items-start gap-3">
                    <div className="rounded-full bg-emerald-100 p-3 text-emerald-700">
                      <Rocket className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-emerald-900">Riepilogo finale</h3>
                      <p className="mt-1 text-sm text-emerald-700">
                        {state.propertyData.name ? `Proprietà principale: ${state.propertyData.name}. ` : "Nessuna proprietà confermata. "}
                        L&apos;attivazione finale usa solo i dati realmente salvati nei passaggi precedenti.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm text-slate-500">Passaggi completati</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">{state.completedSteps.length}/{ONBOARDING_STEPS.length}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm text-slate-500">Passaggi rimandati</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">{state.skippedSteps.length}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm text-slate-500">Automazioni attive</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">{progress?.meta.templateCount ?? 0}</p>
                  </div>
                </div>
                {requiredMissing.length ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    Mancano ancora i passaggi obbligatori: {requiredMissing.join(", ")}.
                  </div>
                ) : (
                  <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-700">
                    Tutti i passaggi obbligatori risultano salvati. Puoi attivare l&apos;onboarding e accedere subito al dashboard.
                  </div>
                )}
              </div>
            ) : null}

            <div className="mt-8 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => {
                  const previous = getPreviousStep(state.currentStep);
                  if (previous) goToStep(previous);
                }}
                disabled={currentIndex === 0 || saving || launching}
                className="inline-flex items-center gap-2 text-sm text-gray-600 transition hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
                Indietro
              </button>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => void persistStep("save_draft")}
                  disabled={saving || launching}
                  className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Salvo…" : "Salva bozza"}
                </button>
                {!currentStepConfig.required && state.currentStep !== "review_launch" ? (
                  <button
                    type="button"
                    onClick={() => void persistStep("skip_step")}
                    disabled={saving || launching}
                    className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Rimanda
                  </button>
                ) : null}
                {state.currentStep === "review_launch" ? (
                  <button
                    type="button"
                    onClick={() => void launchOnboarding()}
                    disabled={launching || Boolean(requiredMissing.length) || Boolean(progress?.meta.hasActivation)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Rocket className="h-4 w-4" />
                    {progress?.meta.hasActivation ? "Onboarding già attivato" : launching ? "Attivazione…" : "Attiva onboarding"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void persistStep()}
                    disabled={saving || launching}
                    className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? "Salvataggio…" : "Continua"}
                    <ChevronRight className="h-4 w-4" />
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
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">Cosa è già persistito</p>
              <div className="mt-4 space-y-3 text-sm text-slate-700">
                <div className="rounded-2xl bg-white/80 p-4">
                  <p className="font-medium">Stato resume</p>
                  <p className="mt-1 text-slate-500">
                    {progress?.resume.available
                      ? `Ripartenza disponibile dal passo ${currentIndex + 1}.`
                      : "Nessuna bozza salvata finora."}
                  </p>
                </div>
                <div className="rounded-2xl bg-white/80 p-4">
                  <p className="font-medium">Backend onboarding</p>
                  <p className="mt-1 text-slate-500">
                    {state.completedSteps.length} passaggi confermati, {state.skippedSteps.length} rimandati, ultimo salvataggio {formatSavedAt(lastSavedAt)}.
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Highlights del passo</p>
              <div className="mt-4 space-y-3">
                {state.currentStep === "property_details" ? (
                  <StepHighlightCard icon={<House className="h-4 w-4" />} title="Bootstrap proprietà" description="Creiamo o aggiorniamo la proprietà reale alla conferma del passaggio." />
                ) : null}
                {state.currentStep === "ical_setup" ? (
                  <StepHighlightCard icon={<CalendarDays className="h-4 w-4" />} title="Sincronizzazione canali" description="I feed iCal vengono salvati sul backend e riutilizzati al resume." />
                ) : null}
                {state.currentStep === "communication_templates" ? (
                  <StepHighlightCard icon={<MessageCircleMore className="h-4 w-4" />} title="Automazioni selezionate" description="Le preferenze restano coerenti fino al review launch." />
                ) : null}
                {state.currentStep === "compliance_checklist" ? (
                  <StepHighlightCard icon={<ShieldCheck className="h-4 w-4" />} title="Compliance reale" description="CIN, ISTAT e checklist si salvano sulla proprietà principale." />
                ) : null}
                {state.currentStep === "review_launch" ? (
                  <StepHighlightCard icon={<Rocket className="h-4 w-4" />} title="Launch gating" description="Il CTA finale controlla i passaggi obbligatori prima di attivare l'account." />
                ) : null}
                {!["property_details", "ical_setup", "communication_templates", "compliance_checklist", "review_launch"].includes(state.currentStep) ? (
                  <StepHighlightCard icon={<Sparkles className="h-4 w-4" />} title="Salvataggio onesto" description="Usa Salva bozza per uscire senza perdere il lavoro del passo corrente." />
                ) : null}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}

function StepHighlightCard({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">{icon}</div>
      <p className="mt-3 text-sm font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}
