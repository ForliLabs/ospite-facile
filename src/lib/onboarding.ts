// Feature 34: Onboarding Wizard Engine
// Guided setup flow from signup to first booking-ready property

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

export const ONBOARDING_STEPS: OnboardingStepConfig[] = [
  {
    id: "welcome",
    title: "Benvenuto",
    description: "Panoramica della piattaforma e obiettivi",
    icon: "👋",
    required: true,
    estimatedMinutes: 1,
  },
  {
    id: "property_details",
    title: "La tua proprietà",
    description: "Aggiungi i dettagli della proprietà o importa da Airbnb",
    icon: "🏠",
    required: true,
    estimatedMinutes: 3,
  },
  {
    id: "ical_setup",
    title: "Calendario",
    description: "Collega i feed iCal da Airbnb, Booking.com e altri",
    icon: "📅",
    required: false,
    estimatedMinutes: 2,
  },
  {
    id: "tax_config",
    title: "Tassa di Soggiorno",
    description: "Configura le regole fiscali del tuo comune",
    icon: "💰",
    required: true,
    estimatedMinutes: 1,
  },
  {
    id: "cleaning_team",
    title: "Team Pulizie",
    description: "Aggiungi il tuo team di pulizia",
    icon: "🧹",
    required: false,
    estimatedMinutes: 2,
  },
  {
    id: "communication_templates",
    title: "Messaggi",
    description: "Scegli i modelli di comunicazione automatica",
    icon: "💬",
    required: false,
    estimatedMinutes: 2,
  },
  {
    id: "compliance_checklist",
    title: "Compliance",
    description: "Verifica i requisiti normativi",
    icon: "✅",
    required: true,
    estimatedMinutes: 2,
  },
  {
    id: "review_launch",
    title: "Riepilogo",
    description: "Rivedi la configurazione e avvia",
    icon: "🚀",
    required: true,
    estimatedMinutes: 1,
  },
];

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
  return ONBOARDING_STEPS.findIndex(s => s.id === step);
}

export function getNextStep(current: OnboardingStep): OnboardingStep | null {
  const idx = getStepIndex(current);
  if (idx < 0 || idx >= ONBOARDING_STEPS.length - 1) return null;
  return ONBOARDING_STEPS[idx + 1].id;
}

export function getPreviousStep(current: OnboardingStep): OnboardingStep | null {
  const idx = getStepIndex(current);
  if (idx <= 0) return null;
  return ONBOARDING_STEPS[idx - 1].id;
}

export function getCompletionPercentage(state: OnboardingState): number {
  const total = ONBOARDING_STEPS.length;
  const done = state.completedSteps.length + state.skippedSteps.length;
  return Math.round((done / total) * 100);
}

export function getEstimatedTimeRemaining(state: OnboardingState): number {
  return ONBOARDING_STEPS
    .filter(s => !state.completedSteps.includes(s.id) && !state.skippedSteps.includes(s.id))
    .reduce((sum, s) => sum + s.estimatedMinutes, 0);
}

// Quick-start defaults for Romagna hosts
export const ROMAGNA_DEFAULTS: Partial<PropertyImportData> = {
  province: "FC",
  city: "Forlì",
  nightlyRate: 85,
  weekendRate: 100,
  minNights: 2,
  cleaningFee: 35,
  amenities: [
    "WiFi", "Aria condizionata", "Lavatrice", "Cucina",
    "TV", "Ferro da stiro", "Asciugacapelli", "Parcheggio",
  ],
};

export function applyQuickStartDefaults(state: OnboardingState): OnboardingState {
  return {
    ...state,
    propertyData: { ...ROMAGNA_DEFAULTS, ...state.propertyData },
    lastUpdatedAt: new Date().toISOString(),
  };
}

// Simulated Airbnb listing scraper (URL → property data)
export function parseAirbnbUrl(url: string): { valid: boolean; listingId?: string } {
  const match = url.match(/airbnb\.[a-z]+\/rooms\/(\d+)/);
  if (match) {
    return { valid: true, listingId: match[1] };
  }
  return { valid: false };
}

export async function importFromAirbnbUrl(url: string): Promise<PropertyImportData | null> {
  const parsed = parseAirbnbUrl(url);
  if (!parsed.valid) return null;

  // In production, this would scrape or use Airbnb API
  // For now, returns a template that the user fills in
  return {
    name: `Proprietà Importata (Airbnb ${parsed.listingId})`,
    address: "",
    city: "",
    province: "",
    description: "Proprietà importata da Airbnb — aggiorna i dettagli",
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
