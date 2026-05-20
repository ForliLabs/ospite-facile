import { importFromCsv, parseAirbnbCsv, type CsvImportResult, type ParsedCsvImportData } from "@/lib/csv-import";
import { prisma } from "@/lib/prisma";

export type OnboardingStep =
  | "welcome"
  | "property_details"
  | "ical_setup"
  | "tax_config"
  | "cleaning_team"
  | "communication_templates"
  | "compliance_checklist"
  | "review_launch";

export interface OnboardingState {
  currentStep: OnboardingStep;
  completedSteps: OnboardingStep[];
  skippedSteps: OnboardingStep[];
  propertyData: Partial<PropertyImportData>;
  startedAt: string;
  lastUpdatedAt: string;
}

export interface PropertyImportData {
  name: string;
  address: string;
  city: string;
  province: string;
  description: string;
  nightlyRate: number;
  weekendRate: number;
  minNights: number;
  cleaningFee: number;
  amenities: string[];
  photos: string[];
  maxGuests: number;
  bedrooms: number;
  bathrooms: number;
  importSource?: string;
  importUrl?: string;
}

export interface OnboardingStepConfig {
  id: OnboardingStep;
  title: string;
  description: string;
  icon: string;
  required: boolean;
  estimatedMinutes: number;
}

export interface OnboardingProgress extends OnboardingState {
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
  resume: OnboardingResumeState;
}

export interface OnboardingMutationResult {
  step: OnboardingStep;
  summary: string;
  entity?: unknown;
  importResult?: CsvImportResult;
  parsedData?: ParsedCsvImportData;
}

export interface OnboardingIcalDraftFeed {
  channel: string;
  direction: string;
  feedUrl: string;
}

export interface OnboardingTaxDraft {
  propertyId?: string;
  municipality: string;
  province: string;
  ratePerPerson: number;
  maxNights: number;
  childExemptAge: number;
  isActive: boolean;
}

export interface OnboardingComplianceDraft {
  propertyId?: string;
  cinCode: string;
  cinStatus: string;
  istatStatus: string;
  checklist: Array<{ label: string; completed: boolean }>;
}

export interface OnboardingDraftData {
  welcome?: {
    name: string;
    planTier: string;
    image?: string;
  };
  property_details?: Partial<PropertyImportData> & { propertyId?: string };
  ical_setup?: {
    propertyId?: string;
    feeds: OnboardingIcalDraftFeed[];
  };
  tax_config?: OnboardingTaxDraft;
  communication_templates?: {
    selectedTriggers: string[];
  };
  compliance_checklist?: OnboardingComplianceDraft;
  cleaning_team?: {
    csvContent: string;
  };
}

export interface OnboardingResumeState {
  available: boolean;
  currentStep: OnboardingStep;
  updatedAt?: string;
  launchedAt?: string;
  draftData: OnboardingDraftData;
}

const ACTIVATION_TRIGGER = "onboarding_activated";
const DEFAULT_COMPLIANCE_ITEMS = [
  { label: "Codice CIN registrato", completed: true },
  { label: "Credenziali Alloggiati Web configurate", completed: true },
  { label: "Tassa di soggiorno registrata presso il comune", completed: true },
];

export const STANDARD_COMMUNICATION_TEMPLATES = [
  {
    name: "Conferma prenotazione",
    trigger: "booking_confirmed",
    channel: "email",
    language: "it",
    subject: "Prenotazione confermata per {{property_name}}",
    body: "Ciao {{guest_name}}, la tua prenotazione per {{property_name}} dal {{check_in}} al {{check_out}} è confermata. Ti invieremo presto tutte le istruzioni utili.",
  },
  {
    name: "Pre-arrivo 48h",
    trigger: "pre_arrival_48h",
    channel: "email",
    language: "it",
    subject: "Mancano 48 ore al tuo arrivo",
    body: "Ciao {{guest_name}}, il tuo arrivo a {{property_name}} è vicino. Qui trovi parcheggio, check-in e riferimenti utili per il soggiorno.",
  },
  {
    name: "Giorno del check-in",
    trigger: "check_in_day",
    channel: "whatsapp",
    language: "it",
    subject: "",
    body: "Benvenuto {{guest_name}}! Oggi ti aspettiamo a {{property_name}}. Check-in dalle {{check_in_time}}.",
  },
  {
    name: "Messaggio metà soggiorno",
    trigger: "mid_stay",
    channel: "whatsapp",
    language: "it",
    subject: "",
    body: "Ciao {{guest_name}}, come procede il soggiorno a {{property_name}}? Se ti serve qualcosa rispondi pure a questo messaggio.",
  },
  {
    name: "Promemoria checkout",
    trigger: "checkout_reminder",
    channel: "email",
    language: "it",
    subject: "Checkout di domani",
    body: "Ti ricordiamo che il checkout da {{property_name}} è previsto domani entro le {{checkout_time}}. Grazie per aver soggiornato con noi.",
  },
  {
    name: "Richiesta recensione",
    trigger: "review_request",
    channel: "email",
    language: "it",
    subject: "Com'è andato il soggiorno?",
    body: "Grazie {{guest_name}} per aver scelto {{property_name}}. Se ti va, lasciaci una recensione: per noi è molto importante.",
  },
] as const;

export const ONBOARDING_STEPS: OnboardingStepConfig[] = [
  {
    id: "welcome",
    title: "Benvenuto",
    description: "Completa il profilo host e conferma il piano di lavoro",
    icon: "👋",
    required: true,
    estimatedMinutes: 1,
  },
  {
    id: "property_details",
    title: "La tua proprietà",
    description: "Aggiungi la prima proprietà o parti dai default per la Romagna",
    icon: "🏠",
    required: true,
    estimatedMinutes: 3,
  },
  {
    id: "ical_setup",
    title: "Calendario",
    description: "Collega i feed iCal da Airbnb, Booking.com e altri canali",
    icon: "📅",
    required: false,
    estimatedMinutes: 2,
  },
  {
    id: "tax_config",
    title: "Tassa di Soggiorno",
    description: "Configura la regola fiscale del comune per la tua prima proprietà",
    icon: "💰",
    required: true,
    estimatedMinutes: 1,
  },
  {
    id: "compliance_checklist",
    title: "Compliance",
    description: "Salva CIN, Alloggiati Web e checklist normativa",
    icon: "✅",
    required: true,
    estimatedMinutes: 2,
  },
  {
    id: "communication_templates",
    title: "Messaggi",
    description: "Installa i modelli standard per le comunicazioni automatiche",
    icon: "💬",
    required: false,
    estimatedMinutes: 2,
  },
  {
    id: "cleaning_team",
    title: "Importa dati",
    description: "Importa prenotazioni storiche da un CSV Airbnb",
    icon: "📥",
    required: false,
    estimatedMinutes: 2,
  },
  {
    id: "review_launch",
    title: "Riepilogo",
    description: "Attiva l'onboarding e salva le automazioni iniziali",
    icon: "🚀",
    required: true,
    estimatedMinutes: 1,
  },
];

class OnboardingError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function parseJsonArray(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.map((entry) => String(entry)) : [];
  } catch {
    return [];
  }
}

function maxIsoDate(values: Array<Date | string | null | undefined>) {
  const timestamps = values
    .map((value) => (value instanceof Date ? value.getTime() : value ? new Date(value).getTime() : Number.NaN))
    .filter((value) => !Number.isNaN(value));

  if (timestamps.length === 0) {
    return new Date().toISOString();
  }

  return new Date(Math.max(...timestamps)).toISOString();
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function asString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function asNumber(value: unknown, fallback: number) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.map((entry) => String(entry).trim()).filter(Boolean)
    : [];
}

function isOnboardingStep(value: unknown): value is OnboardingStep {
  return ONBOARDING_STEPS.some((step) => step.id === value);
}

function parseOnboardingStepArray(value: string | null | undefined): OnboardingStep[] {
  if (!value) return [];

  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((entry): entry is OnboardingStep => isOnboardingStep(entry))
      : [];
  } catch {
    return [];
  }
}

function parseOnboardingDraftData(value: string | null | undefined): OnboardingDraftData {
  if (!value) return {};

  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as OnboardingDraftData) : {};
  } catch {
    return {};
  }
}

function mergeOnboardingDraftData(current: OnboardingDraftData, next: OnboardingDraftData) {
  const merged = { ...current } as Record<string, unknown>;

  for (const [key, value] of Object.entries(next)) {
    if (!value) {
      delete merged[key];
      continue;
    }

    const previous = merged[key];
    merged[key] =
      previous && typeof previous === "object" && !Array.isArray(previous) && typeof value === "object" && !Array.isArray(value)
        ? { ...(previous as Record<string, unknown>), ...(value as Record<string, unknown>) }
        : value;
  }

  return merged as OnboardingDraftData;
}

function sanitizeChecklistInput(value: unknown) {
  const rawChecklist = Array.isArray(value)
    ? value.map((entry) => ({
        label: asString(asRecord(entry).label),
        completed: Boolean(asRecord(entry).completed),
      }))
    : DEFAULT_COMPLIANCE_ITEMS;

  return rawChecklist.filter((entry) => entry.label);
}

function extractSelectedTriggers(payload: Record<string, unknown>) {
  return Array.from(new Set(asStringArray(payload.selectedTriggers)));
}

function extractIcalDraftFeeds(payload: Record<string, unknown>): OnboardingIcalDraftFeed[] {
  if (Array.isArray(payload.feeds)) {
    return payload.feeds
      .map((entry) => asRecord(entry))
      .map((entry) => ({
        channel: asString(entry.channel) || "Other",
        direction: asString(entry.direction) || "import",
        feedUrl: asString(entry.feedUrl),
      }))
      .filter((entry) => entry.feedUrl);
  }

  return [
    { channel: "Airbnb", direction: "import", feedUrl: asString(payload.airbnbUrl) },
    { channel: "Booking.com", direction: "import", feedUrl: asString(payload.bookingUrl) },
    { channel: "Vrbo", direction: "import", feedUrl: asString(payload.vrboUrl) },
  ].filter((entry) => entry.feedUrl);
}

function buildDraftDataForStep(step: OnboardingStep, payload: Record<string, unknown>): OnboardingDraftData {
  switch (step) {
    case "welcome":
      return {
        welcome: {
          name: asString(payload.name),
          planTier: asString(payload.planTier),
          image: asString(payload.image),
        },
      };

    case "property_details": {
      const propertyInput = asRecord(payload.propertyData ?? payload);
      return {
        property_details: {
          propertyId: asString(propertyInput.propertyId),
          name: asString(propertyInput.name),
          address: asString(propertyInput.address),
          city: asString(propertyInput.city),
          province: asString(propertyInput.province),
          description: asString(propertyInput.description),
          nightlyRate: asNumber(propertyInput.nightlyRate, 0),
          weekendRate: asNumber(propertyInput.weekendRate, 0),
          minNights: asNumber(propertyInput.minNights, 0),
          cleaningFee: asNumber(propertyInput.cleaningFee, 0),
          amenities: asStringArray(propertyInput.amenities),
          photos: asStringArray(propertyInput.photos),
          maxGuests: asNumber(propertyInput.maxGuests, 0),
          bedrooms: asNumber(propertyInput.bedrooms, 0),
          bathrooms: asNumber(propertyInput.bathrooms, 0),
          importSource: asString(propertyInput.importSource),
          importUrl: asString(propertyInput.importUrl),
        },
      };
    }

    case "ical_setup":
      return {
        ical_setup: {
          propertyId: asString(payload.propertyId),
          feeds: extractIcalDraftFeeds(payload),
        },
      };

    case "tax_config":
      return {
        tax_config: {
          propertyId: asString(payload.propertyId),
          municipality: asString(payload.municipality),
          province: asString(payload.province),
          ratePerPerson: asNumber(payload.ratePerPerson, 0),
          maxNights: asNumber(payload.maxNights, 0),
          childExemptAge: asNumber(payload.childExemptAge, 0),
          isActive: payload.isActive === false ? false : true,
        },
      };

    case "communication_templates":
      return {
        communication_templates: {
          selectedTriggers: extractSelectedTriggers(payload),
        },
      };

    case "compliance_checklist":
      return {
        compliance_checklist: {
          propertyId: asString(payload.propertyId),
          cinCode: asString(payload.cinCode),
          cinStatus: asString(payload.cinStatus),
          istatStatus: asString(payload.istatStatus),
          checklist: sanitizeChecklistInput(payload.checklist),
        },
      };

    case "cleaning_team":
      return {
        cleaning_team: {
          csvContent: typeof payload.csvContent === "string" ? payload.csvContent : "",
        },
      };

    case "review_launch":
      return {};

    default:
      return {};
  }
}

async function saveOnboardingSessionState(
  userId: string,
  options: {
    currentStep?: OnboardingStep;
    skippedSteps?: OnboardingStep[];
    draftData?: OnboardingDraftData;
    launchedAt?: Date | null;
  }
) {
  const existing = await prisma.onboardingSession.findUnique({ where: { userId } });
  const mergedDraftData = mergeOnboardingDraftData(
    parseOnboardingDraftData(existing?.draftData),
    options.draftData ?? {}
  );

  return prisma.onboardingSession.upsert({
    where: { userId },
    update: {
      currentStep: options.currentStep ?? (isOnboardingStep(existing?.currentStep) ? existing.currentStep : "welcome"),
      skippedSteps: JSON.stringify(options.skippedSteps ?? parseOnboardingStepArray(existing?.skippedSteps)),
      draftData: JSON.stringify(mergedDraftData),
      launchedAt: options.launchedAt === undefined ? existing?.launchedAt : options.launchedAt,
    },
    create: {
      userId,
      currentStep: options.currentStep ?? "welcome",
      skippedSteps: JSON.stringify(options.skippedSteps ?? []),
      draftData: JSON.stringify(mergedDraftData),
      launchedAt: options.launchedAt ?? null,
    },
  });
}

export async function saveOnboardingDraft(
  userId: string,
  step: OnboardingStep,
  payload: Record<string, unknown> = {},
  options: {
    currentStep?: OnboardingStep;
    skippedSteps?: OnboardingStep[];
    launchedAt?: Date | null;
  } = {}
) {
  return saveOnboardingSessionState(userId, {
    currentStep: options.currentStep ?? step,
    skippedSteps: options.skippedSteps,
    launchedAt: options.launchedAt,
    draftData: buildDraftDataForStep(step, payload),
  });
}

async function getUserProperty(userId: string, propertyId?: string) {
  if (propertyId) {
    const property = await prisma.property.findFirst({ where: { id: propertyId, userId } });
    if (!property) {
      throw new OnboardingError("Proprietà non trovata", 404);
    }
    return property;
  }

  return prisma.property.findFirst({ where: { userId }, orderBy: { createdAt: "asc" } });
}

async function ensureStandardTemplates() {
  const templates = [];

  for (const template of STANDARD_COMMUNICATION_TEMPLATES) {
    const existing = await prisma.communicationTemplate.findFirst({
      where: {
        name: template.name,
        trigger: template.trigger,
        channel: template.channel,
        language: template.language,
      },
    });

    if (existing) {
      templates.push(existing);
      continue;
    }

    const created = await prisma.communicationTemplate.create({ data: template });
    templates.push(created);
  }

  return templates;
}

async function ensureActivation(userId: string, selectedTriggers?: string[], createActivationRule = true) {
  const templates = await ensureStandardTemplates();
  const defaultDelays: Record<string, number> = {
    booking_confirmed: 0,
    pre_arrival_48h: 48,
    check_in_day: 8,
    mid_stay: 24,
    checkout_reminder: 18,
    review_request: 20,
  };
  const selectedTriggerSet = selectedTriggers ? new Set(selectedTriggers) : null;

  for (const template of templates) {
    const existingRule = await prisma.communicationRule.findFirst({
      where: { userId, templateId: template.id, trigger: template.trigger },
    });
    const isActive = selectedTriggerSet ? selectedTriggerSet.has(template.trigger) : true;

    if (existingRule) {
      if (selectedTriggerSet) {
        await prisma.communicationRule.update({
          where: { id: existingRule.id },
          data: { isActive },
        });
      }
      continue;
    }

    await prisma.communicationRule.create({
      data: {
        userId,
        templateId: template.id,
        trigger: template.trigger,
        delayHours: defaultDelays[template.trigger] ?? 0,
        isActive,
      },
    });
  }

  const activationRule = await prisma.communicationRule.findFirst({
    where: { userId, trigger: ACTIVATION_TRIGGER },
  });

  if (!createActivationRule) {
    return activationRule ?? null;
  }

  if (activationRule) {
    return activationRule;
  }

  return prisma.communicationRule.create({
    data: {
      userId,
      templateId: templates[0]?.id ?? "onboarding-activation",
      trigger: ACTIVATION_TRIGGER,
      delayHours: 0,
      isActive: true,
    },
  });
}

function inferImportedPropertyData(property: Awaited<ReturnType<typeof prisma.property.findFirst>>) {
  if (!property) return {};

  return {
    name: property.name,
    address: property.address,
    city: property.city,
    province: property.province,
    description: property.description,
    nightlyRate: property.nightlyRate,
    weekendRate: property.weekendRate,
    minNights: property.minNights,
    cleaningFee: property.cleaningFee,
    amenities: [],
    photos: parseJsonArray(property.photos),
    maxGuests: 4,
    bedrooms: 1,
    bathrooms: 1,
  } satisfies Partial<PropertyImportData>;
}

export function createOnboardingState(): OnboardingState {
  return {
    currentStep: "welcome",
    completedSteps: [],
    skippedSteps: [],
    propertyData: {},
    startedAt: new Date().toISOString(),
    lastUpdatedAt: new Date().toISOString(),
  };
}

export function getStepIndex(step: OnboardingStep): number {
  return ONBOARDING_STEPS.findIndex((config) => config.id === step);
}

export function getNextStep(current: OnboardingStep): OnboardingStep | null {
  const index = getStepIndex(current);
  if (index < 0 || index >= ONBOARDING_STEPS.length - 1) return null;
  return ONBOARDING_STEPS[index + 1].id;
}

export function getPreviousStep(current: OnboardingStep): OnboardingStep | null {
  const index = getStepIndex(current);
  if (index <= 0) return null;
  return ONBOARDING_STEPS[index - 1].id;
}

export function getCompletionPercentage(state: OnboardingState): number {
  const total = ONBOARDING_STEPS.length;
  const done = state.completedSteps.length + state.skippedSteps.length;
  return Math.round((done / total) * 100);
}

export function getEstimatedTimeRemaining(state: OnboardingState): number {
  return ONBOARDING_STEPS
    .filter((step) => !state.completedSteps.includes(step.id) && !state.skippedSteps.includes(step.id))
    .reduce((sum, step) => sum + step.estimatedMinutes, 0);
}

export const ROMAGNA_DEFAULTS: Partial<PropertyImportData> = {
  province: "FC",
  city: "Forlì",
  nightlyRate: 85,
  weekendRate: 100,
  minNights: 2,
  cleaningFee: 35,
  amenities: [
    "WiFi",
    "Aria condizionata",
    "Lavatrice",
    "Cucina",
    "TV",
    "Ferro da stiro",
    "Asciugacapelli",
    "Parcheggio",
  ],
};

export function applyQuickStartDefaults(state: OnboardingState): OnboardingState {
  return {
    ...state,
    propertyData: { ...ROMAGNA_DEFAULTS, ...state.propertyData },
    lastUpdatedAt: new Date().toISOString(),
  };
}

export function parseAirbnbUrl(url: string): { valid: boolean; listingId?: string } {
  const match = url.match(/airbnb\.[a-z.]+\/rooms\/(\d+)/i);
  return match ? { valid: true, listingId: match[1] } : { valid: false };
}

export async function importFromAirbnbUrl(url: string): Promise<PropertyImportData | null> {
  const parsed = parseAirbnbUrl(url);
  if (!parsed.valid) return null;

  return {
    name: `Proprietà Importata (Airbnb ${parsed.listingId})`,
    address: "",
    city: ROMAGNA_DEFAULTS.city ?? "Forlì",
    province: ROMAGNA_DEFAULTS.province ?? "FC",
    description: "Proprietà importata da Airbnb — aggiorna i dettagli anagrafici prima della pubblicazione.",
    nightlyRate: 0,
    weekendRate: 0,
    minNights: 1,
    cleaningFee: 0,
    amenities: [],
    photos: [],
    maxGuests: 4,
    bedrooms: 1,
    bathrooms: 1,
    importSource: "airbnb",
    importUrl: url,
  };
}

export async function getOnboardingProgress(userId: string): Promise<OnboardingProgress> {
  const [user, onboardingSession, properties] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.onboardingSession.findUnique({ where: { userId } }),
    prisma.property.findMany({
      where: { userId },
      include: { compliance: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  if (!user) {
    throw new OnboardingError("Utente non trovato", 404);
  }

  const propertyIds = properties.map((property) => property.id);
  const municipalities = [...new Set(properties.map((property) => `${property.city}::${property.province}`))];
  const draftData = parseOnboardingDraftData(onboardingSession?.draftData);
  const savedSkippedSteps = parseOnboardingStepArray(onboardingSession?.skippedSteps);

  const [icalFeedCount, bookingCount, communicationRules, activationRule, complianceItemsCount, taxRuleCount] = await Promise.all([
    propertyIds.length > 0 ? prisma.iCalFeed.count({ where: { propertyId: { in: propertyIds } } }) : Promise.resolve(0),
    propertyIds.length > 0 ? prisma.booking.count({ where: { propertyId: { in: propertyIds } } }) : Promise.resolve(0),
    prisma.communicationRule.findMany({
      where: { userId, trigger: { not: ACTIVATION_TRIGGER } },
      select: { trigger: true, isActive: true },
    }),
    prisma.communicationRule.findFirst({ where: { userId, trigger: ACTIVATION_TRIGGER } }),
    propertyIds.length > 0 ? prisma.complianceCheckItem.count({ where: { propertyId: { in: propertyIds }, completed: true } }) : Promise.resolve(0),
    municipalities.length > 0
      ? prisma.municipalityTaxRule.count({
          where: {
            isActive: true,
            OR: municipalities.map((entry) => {
              const [municipality, province] = entry.split("::");
              return { municipality, province };
            }),
          },
        })
      : Promise.resolve(0),
  ]);

  const completedSteps: OnboardingStep[] = [];

  if (user.name?.trim()) {
    completedSteps.push("welcome");
  }
  if (properties.length > 0) {
    completedSteps.push("property_details");
  }
  if (icalFeedCount > 0) {
    completedSteps.push("ical_setup");
  }
  if (properties.length > 0 && taxRuleCount > 0) {
    completedSteps.push("tax_config");
  }
  if (properties.some((property) => property.cinCode?.trim()) || complianceItemsCount > 0) {
    completedSteps.push("compliance_checklist");
  }
  if (communicationRules.length > 0) {
    completedSteps.push("communication_templates");
  }
  if (bookingCount > 0) {
    completedSteps.push("cleaning_team");
  }
  if (activationRule) {
    completedSteps.push("review_launch");
  }

  const requiredSteps = ONBOARDING_STEPS.filter((step) => step.required).map((step) => step.id);
  const isComplete = requiredSteps.every((step) => completedSteps.includes(step));
  const skippedSteps = Array.from(new Set([
    ...savedSkippedSteps,
    ...(activationRule
      ? ONBOARDING_STEPS.filter((step) => !step.required && !completedSteps.includes(step.id)).map((step) => step.id)
      : []),
  ])).filter((step) => !completedSteps.includes(step));

  const firstIncompleteStep = ONBOARDING_STEPS.find(
    (step) => !completedSteps.includes(step.id) && !skippedSteps.includes(step.id)
  )?.id ?? "review_launch";

  const resumeStep = isOnboardingStep(onboardingSession?.currentStep) ? onboardingSession.currentStep : firstIncompleteStep;
  const currentStep = activationRule
    ? "review_launch"
    : !completedSteps.includes(resumeStep) && !skippedSteps.includes(resumeStep)
      ? resumeStep
      : firstIncompleteStep;

  const firstProperty = properties[0] ?? null;
  const activeTemplateCount = communicationRules.filter((rule) => rule.isActive).length;

  return {
    currentStep,
    completedSteps,
    skippedSteps,
    propertyData: {
      ...inferImportedPropertyData(firstProperty),
      ...(draftData.property_details ?? {}),
    },
    startedAt: onboardingSession?.startedAt.toISOString() ?? user.createdAt.toISOString(),
    lastUpdatedAt: maxIsoDate([
      onboardingSession?.updatedAt,
      user.updatedAt,
      firstProperty?.updatedAt,
      activationRule?.createdAt,
    ]),
    isComplete,
    meta: {
      propertyCount: properties.length,
      bookingCount,
      icalFeedCount,
      templateCount: activeTemplateCount,
      complianceCount: complianceItemsCount,
      hasActivation: Boolean(activationRule),
      hostName: user.name?.trim() ?? "",
      planTier: user.planTier,
      lastSavedAt: onboardingSession?.updatedAt?.toISOString(),
      launchedAt: onboardingSession?.launchedAt?.toISOString(),
    },
    resume: {
      available: Boolean(onboardingSession) || completedSteps.length > 0 || skippedSteps.length > 0,
      currentStep,
      updatedAt: onboardingSession?.updatedAt?.toISOString(),
      launchedAt: onboardingSession?.launchedAt?.toISOString(),
      draftData,
    },
  };
}

export async function isOnboardingComplete(userId: string): Promise<boolean> {
  const progress = await getOnboardingProgress(userId);
  return progress.isComplete;
}

export async function processOnboardingStep(
  userId: string,
  step: OnboardingStep,
  payload: Record<string, unknown> = {}
): Promise<OnboardingMutationResult> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new OnboardingError("Utente non trovato", 404);
  }

  switch (step) {
    case "welcome": {
      const updateData: { name?: string | null; image?: string | null; planTier?: string } = {};
      const name = asString(payload.name);
      const image = asString(payload.image);
      const planTier = asString(payload.planTier);

      if (name) updateData.name = name;
      if (payload.image !== undefined) updateData.image = image || null;
      if (planTier) updateData.planTier = planTier;

      const updatedUser = Object.keys(updateData).length > 0
        ? await prisma.user.update({ where: { id: userId }, data: updateData })
        : user;

      return {
        step,
        summary: "Profilo host aggiornato",
        entity: { id: updatedUser.id, name: updatedUser.name, planTier: updatedUser.planTier },
      };
    }

    case "property_details": {
      const input = asRecord(payload.propertyData ?? payload);
      const propertyName = asString(input.name);
      if (!propertyName) {
        throw new OnboardingError("Il nome della proprietà è obbligatorio");
      }

      const mergedDefaults = { ...ROMAGNA_DEFAULTS, ...input };
      const propertyId = asString(input.propertyId);
      const existingProperty = propertyId
        ? await prisma.property.findFirst({ where: { id: propertyId, userId } })
        : await prisma.property.findFirst({ where: { userId, name: propertyName } });

      const channels = input.importSource
        ? JSON.stringify([{ source: asString(input.importSource), url: asString(input.importUrl) }])
        : existingProperty?.channels;

      const propertyData = {
        userId,
        name: propertyName,
        address: asString(mergedDefaults.address),
        city: asString(mergedDefaults.city) || String(ROMAGNA_DEFAULTS.city),
        province: asString(mergedDefaults.province) || String(ROMAGNA_DEFAULTS.province),
        description: asString(mergedDefaults.description),
        nightlyRate: asNumber(mergedDefaults.nightlyRate, ROMAGNA_DEFAULTS.nightlyRate ?? 85),
        weekendRate: asNumber(mergedDefaults.weekendRate, ROMAGNA_DEFAULTS.weekendRate ?? 100),
        minNights: Math.max(1, Math.round(asNumber(mergedDefaults.minNights, ROMAGNA_DEFAULTS.minNights ?? 2))),
        cleaningFee: asNumber(mergedDefaults.cleaningFee, ROMAGNA_DEFAULTS.cleaningFee ?? 35),
        photos: JSON.stringify(asStringArray(mergedDefaults.photos)),
        channels,
      };

      const property = existingProperty
        ? await prisma.property.update({ where: { id: existingProperty.id }, data: propertyData })
        : await prisma.property.create({ data: propertyData });

      return {
        step,
        summary: existingProperty ? "Proprietà aggiornata" : "Prima proprietà creata",
        entity: property,
      };
    }

    case "ical_setup": {
      const property = await getUserProperty(userId, asString(payload.propertyId) || undefined);
      if (!property) {
        throw new OnboardingError("Aggiungi prima una proprietà");
      }

      const feeds = extractIcalDraftFeeds(payload);

      if (feeds.length === 0) {
        throw new OnboardingError("Fornisci almeno un feed iCal valido");
      }

      const syncedFeeds = [];
      for (const feed of feeds) {
        const existingFeed = await prisma.iCalFeed.findFirst({
          where: {
            propertyId: property.id,
            channel: feed.channel,
            direction: feed.direction,
          },
        });

        const savedFeed = existingFeed
          ? await prisma.iCalFeed.update({
              where: { id: existingFeed.id },
              data: { feedUrl: feed.feedUrl, syncStatus: "idle", errorMsg: null },
            })
          : await prisma.iCalFeed.create({
              data: {
                propertyId: property.id,
                channel: feed.channel,
                direction: feed.direction,
                feedUrl: feed.feedUrl,
                syncStatus: "idle",
              },
            });

        syncedFeeds.push(savedFeed);
      }

      return {
        step,
        summary: `${syncedFeeds.length} feed iCal collegati`,
        entity: syncedFeeds,
      };
    }

    case "tax_config": {
      const property = await getUserProperty(userId, asString(payload.propertyId) || undefined);
      const municipality = asString(payload.municipality) || property?.city || "Forlì";
      const province = asString(payload.province) || property?.province || "FC";
      const ruleInput = {
        municipality,
        province,
        ratePerPerson: asNumber(payload.ratePerPerson, municipality === "Cesena" ? 2.5 : municipality === "Bertinoro" ? 1.5 : municipality === "Cesenatico" ? 2.2 : 2),
        maxNights: Math.max(1, Math.round(asNumber(payload.maxNights, 7))),
        childExemptAge: Math.max(0, Math.round(asNumber(payload.childExemptAge, 14))),
        isActive: payload.isActive === false ? false : true,
      };

      const existingRule = await prisma.municipalityTaxRule.findFirst({
        where: { municipality, province },
      });

      const rule = existingRule
        ? await prisma.municipalityTaxRule.update({ where: { id: existingRule.id }, data: ruleInput })
        : await prisma.municipalityTaxRule.create({ data: ruleInput });

      return {
        step,
        summary: `Regola tassa di soggiorno salvata per ${municipality}`,
        entity: rule,
      };
    }

    case "compliance_checklist": {
      const property = await getUserProperty(userId, asString(payload.propertyId) || undefined);
      if (!property) {
        throw new OnboardingError("Aggiungi prima una proprietà");
      }

      const cinCode = asString(payload.cinCode) || property.cinCode || `IT${property.province}AUTO${property.id.slice(-6).toUpperCase()}`;
      const cinStatus = asString(payload.cinStatus) || property.cinStatus || "Registrato";
      const istatStatus = asString(payload.istatStatus) || property.istatStatus || "Da inviare";
      const checklistInput = sanitizeChecklistInput(payload.checklist);

      const updatedProperty = await prisma.property.update({
        where: { id: property.id },
        data: { cinCode, cinStatus, istatStatus },
      });

      await prisma.compliance.upsert({
        where: { propertyId: property.id },
        update: { cinCode, cinStatus, istatStatus },
        create: {
          propertyId: property.id,
          cinCode,
          cinStatus,
          istatStatus,
        },
      });

      for (const item of checklistInput.filter((entry) => entry.label)) {
        const existingItem = await prisma.complianceCheckItem.findFirst({
          where: { propertyId: property.id, label: item.label },
        });

        if (existingItem) {
          await prisma.complianceCheckItem.update({
            where: { id: existingItem.id },
            data: { completed: item.completed },
          });
        } else {
          await prisma.complianceCheckItem.create({
            data: { propertyId: property.id, label: item.label, completed: item.completed },
          });
        }
      }

      return {
        step,
        summary: "Compliance della proprietà aggiornata",
        entity: updatedProperty,
      };
    }

    case "communication_templates": {
      const templates = await ensureStandardTemplates();
      const selectedTriggers = extractSelectedTriggers(payload);

      if (selectedTriggers.length === 0) {
        throw new OnboardingError("Seleziona almeno un'automazione oppure salta il passaggio");
      }

      await ensureActivation(userId, selectedTriggers, false);

      const configuredRules = await prisma.communicationRule.findMany({
        where: { userId, trigger: { in: selectedTriggers } },
        orderBy: { trigger: "asc" },
      });

      return {
        step,
        summary: `${configuredRules.filter((rule) => rule.isActive).length} automazioni configurate`,
        entity: {
          templates,
          rules: configuredRules,
        },
      };
    }

    case "cleaning_team": {
      const parsedData = payload.parsedData && typeof payload.parsedData === "object"
        ? (payload.parsedData as ParsedCsvImportData)
        : parseAirbnbCsv(asString(payload.csvContent));

      if (parsedData.bookings.length === 0) {
        throw new OnboardingError(parsedData.errors[0] ?? "Nessuna prenotazione valida trovata nel CSV");
      }

      const importResult = await importFromCsv(userId, parsedData);
      return {
        step,
        summary: `${importResult.createdBookings + importResult.updatedBookings} prenotazioni importate`,
        parsedData,
        importResult,
      };
    }

    case "review_launch": {
      const progress = await getOnboardingProgress(userId);
      const missingRequired = ONBOARDING_STEPS.filter(
        (config) => config.required && config.id !== "review_launch" && !progress.completedSteps.includes(config.id)
      ).map((config) => config.title);

      if (missingRequired.length > 0) {
        throw new OnboardingError(`Completare prima i passaggi obbligatori: ${missingRequired.join(", ")}`, 409);
      }

      const selectedTriggers = progress.resume.draftData.communication_templates?.selectedTriggers;
      const activation = await ensureActivation(
        userId,
        selectedTriggers && selectedTriggers.length > 0 ? selectedTriggers : undefined
      );
      await saveOnboardingSessionState(userId, {
        currentStep: "review_launch",
        skippedSteps: progress.skippedSteps,
        launchedAt: new Date(),
      });

      return {
        step,
        summary: "Onboarding attivato con successo",
        entity: activation,
      };
    }

    default:
      throw new OnboardingError("Passaggio onboarding non supportato", 400);
  }
}

export function getOnboardingErrorStatus(error: unknown) {
  return error instanceof OnboardingError ? error.status : 500;
}
