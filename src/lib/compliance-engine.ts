// Feature 33: Multi-Region Compliance Engine
// Configurable, region-aware compliance rules for tax, filing, ISTAT across municipalities

export interface ComplianceRegion {
  id: string;
  regionName: string;
  provinceName: string;
  provinceCode: string;
  municipalities: MunicipalityConfig[];
  alloggiatiQuestura: string;
  istatReportingFormat: string;
  cinValidationPattern: string;
}

export interface MunicipalityConfig {
  name: string;
  taxRatePerPerson: number;
  taxMaxNights: number;
  taxChildExemptAge: number;
  taxExemptions: TaxExemption[];
  maxOccupancyPerRoom: number;
  filingDeadlineDays: number; // days from check-in for Alloggiati filing
  isActive: boolean;
}

export interface TaxExemption {
  category: string;
  description: string;
  exemptionType: 'full' | 'partial';
  discountPercent?: number;
}

export interface ComplianceCheckResult {
  compliant: boolean;
  checks: ComplianceCheck[];
  score: number; // 0-100
  recommendations: string[];
}

export interface ComplianceCheck {
  name: string;
  status: 'pass' | 'fail' | 'warning' | 'not_applicable';
  message: string;
  severity: 'info' | 'warning' | 'critical';
}

// --- Emilia-Romagna Region Data ---

const FORLI_CESENA_MUNICIPALITIES: MunicipalityConfig[] = [
  {
    name: "Forlì",
    taxRatePerPerson: 2.0,
    taxMaxNights: 7,
    taxChildExemptAge: 14,
    taxExemptions: [
      { category: "residenti", description: "Residenti nel comune", exemptionType: "full" },
      { category: "lavoratori", description: "Lavoratori con contratto", exemptionType: "full" },
    ],
    maxOccupancyPerRoom: 4,
    filingDeadlineDays: 1,
    isActive: true,
  },
  {
    name: "Cesena",
    taxRatePerPerson: 2.5,
    taxMaxNights: 5,
    taxChildExemptAge: 12,
    taxExemptions: [
      { category: "residenti", description: "Residenti nel comune", exemptionType: "full" },
    ],
    maxOccupancyPerRoom: 4,
    filingDeadlineDays: 1,
    isActive: true,
  },
  {
    name: "Cesenatico",
    taxRatePerPerson: 3.0,
    taxMaxNights: 7,
    taxChildExemptAge: 14,
    taxExemptions: [],
    maxOccupancyPerRoom: 6,
    filingDeadlineDays: 1,
    isActive: true,
  },
  {
    name: "Bertinoro",
    taxRatePerPerson: 1.5,
    taxMaxNights: 7,
    taxChildExemptAge: 10,
    taxExemptions: [],
    maxOccupancyPerRoom: 4,
    filingDeadlineDays: 1,
    isActive: true,
  },
  {
    name: "Forlimpopoli",
    taxRatePerPerson: 1.5,
    taxMaxNights: 7,
    taxChildExemptAge: 12,
    taxExemptions: [],
    maxOccupancyPerRoom: 4,
    filingDeadlineDays: 1,
    isActive: true,
  },
  {
    name: "Meldola",
    taxRatePerPerson: 1.0,
    taxMaxNights: 7,
    taxChildExemptAge: 12,
    taxExemptions: [],
    maxOccupancyPerRoom: 4,
    filingDeadlineDays: 1,
    isActive: true,
  },
  {
    name: "Savignano sul Rubicone",
    taxRatePerPerson: 2.0,
    taxMaxNights: 7,
    taxChildExemptAge: 14,
    taxExemptions: [],
    maxOccupancyPerRoom: 4,
    filingDeadlineDays: 1,
    isActive: true,
  },
];

const RIMINI_MUNICIPALITIES: MunicipalityConfig[] = [
  {
    name: "Rimini",
    taxRatePerPerson: 3.0,
    taxMaxNights: 7,
    taxChildExemptAge: 14,
    taxExemptions: [
      { category: "residenti", description: "Residenti nel comune", exemptionType: "full" },
      { category: "accompagnatori_sanitari", description: "Accompagnatori per cure mediche", exemptionType: "full" },
    ],
    maxOccupancyPerRoom: 6,
    filingDeadlineDays: 1,
    isActive: true,
  },
  {
    name: "Riccione",
    taxRatePerPerson: 3.0,
    taxMaxNights: 7,
    taxChildExemptAge: 14,
    taxExemptions: [],
    maxOccupancyPerRoom: 6,
    filingDeadlineDays: 1,
    isActive: true,
  },
  {
    name: "Cattolica",
    taxRatePerPerson: 2.5,
    taxMaxNights: 7,
    taxChildExemptAge: 14,
    taxExemptions: [],
    maxOccupancyPerRoom: 4,
    filingDeadlineDays: 1,
    isActive: true,
  },
  {
    name: "Misano Adriatico",
    taxRatePerPerson: 2.0,
    taxMaxNights: 7,
    taxChildExemptAge: 14,
    taxExemptions: [],
    maxOccupancyPerRoom: 4,
    filingDeadlineDays: 1,
    isActive: true,
  },
  {
    name: "Bellaria-Igea Marina",
    taxRatePerPerson: 2.5,
    taxMaxNights: 7,
    taxChildExemptAge: 14,
    taxExemptions: [],
    maxOccupancyPerRoom: 4,
    filingDeadlineDays: 1,
    isActive: true,
  },
  {
    name: "Santarcangelo di Romagna",
    taxRatePerPerson: 2.0,
    taxMaxNights: 7,
    taxChildExemptAge: 14,
    taxExemptions: [],
    maxOccupancyPerRoom: 4,
    filingDeadlineDays: 1,
    isActive: true,
  },
];

const RAVENNA_MUNICIPALITIES: MunicipalityConfig[] = [
  {
    name: "Ravenna",
    taxRatePerPerson: 3.0,
    taxMaxNights: 7,
    taxChildExemptAge: 14,
    taxExemptions: [
      { category: "residenti", description: "Residenti nel comune", exemptionType: "full" },
    ],
    maxOccupancyPerRoom: 4,
    filingDeadlineDays: 1,
    isActive: true,
  },
  {
    name: "Cervia",
    taxRatePerPerson: 3.5,
    taxMaxNights: 7,
    taxChildExemptAge: 14,
    taxExemptions: [],
    maxOccupancyPerRoom: 6,
    filingDeadlineDays: 1,
    isActive: true,
  },
  {
    name: "Faenza",
    taxRatePerPerson: 2.0,
    taxMaxNights: 7,
    taxChildExemptAge: 12,
    taxExemptions: [],
    maxOccupancyPerRoom: 4,
    filingDeadlineDays: 1,
    isActive: true,
  },
];

const BOLOGNA_MUNICIPALITIES: MunicipalityConfig[] = [
  {
    name: "Bologna",
    taxRatePerPerson: 5.0,
    taxMaxNights: 7,
    taxChildExemptAge: 14,
    taxExemptions: [
      { category: "residenti", description: "Residenti nel comune", exemptionType: "full" },
      { category: "studenti", description: "Studenti universitari iscritti", exemptionType: "full" },
    ],
    maxOccupancyPerRoom: 4,
    filingDeadlineDays: 1,
    isActive: true,
  },
  {
    name: "Imola",
    taxRatePerPerson: 2.5,
    taxMaxNights: 7,
    taxChildExemptAge: 14,
    taxExemptions: [],
    maxOccupancyPerRoom: 4,
    filingDeadlineDays: 1,
    isActive: true,
  },
];

// --- Region Registry ---

export const COMPLIANCE_REGIONS: ComplianceRegion[] = [
  {
    id: "fc",
    regionName: "Emilia-Romagna",
    provinceName: "Forlì-Cesena",
    provinceCode: "FC",
    municipalities: FORLI_CESENA_MUNICIPALITIES,
    alloggiatiQuestura: "Questura di Forlì-Cesena",
    istatReportingFormat: "C/59",
    cinValidationPattern: "^IT\\d{3}FC\\d{6}$",
  },
  {
    id: "rn",
    regionName: "Emilia-Romagna",
    provinceName: "Rimini",
    provinceCode: "RN",
    municipalities: RIMINI_MUNICIPALITIES,
    alloggiatiQuestura: "Questura di Rimini",
    istatReportingFormat: "C/59",
    cinValidationPattern: "^IT\\d{3}RN\\d{6}$",
  },
  {
    id: "ra",
    regionName: "Emilia-Romagna",
    provinceName: "Ravenna",
    provinceCode: "RA",
    municipalities: RAVENNA_MUNICIPALITIES,
    alloggiatiQuestura: "Questura di Ravenna",
    istatReportingFormat: "C/59",
    cinValidationPattern: "^IT\\d{3}RA\\d{6}$",
  },
  {
    id: "bo",
    regionName: "Emilia-Romagna",
    provinceName: "Bologna",
    provinceCode: "BO",
    municipalities: BOLOGNA_MUNICIPALITIES,
    alloggiatiQuestura: "Questura di Bologna",
    istatReportingFormat: "C/59",
    cinValidationPattern: "^IT\\d{3}BO\\d{6}$",
  },
];

// --- Compliance Engine Functions ---

export function getRegionByProvince(provinceCode: string): ComplianceRegion | undefined {
  return COMPLIANCE_REGIONS.find(r => r.provinceCode === provinceCode);
}

export function getMunicipalityConfig(municipality: string, provinceCode?: string): MunicipalityConfig | undefined {
  const regions = provinceCode
    ? COMPLIANCE_REGIONS.filter(r => r.provinceCode === provinceCode)
    : COMPLIANCE_REGIONS;

  for (const region of regions) {
    const config = region.municipalities.find(
      m => m.name.toLowerCase() === municipality.toLowerCase()
    );
    if (config) return config;
  }
  return undefined;
}

export function calculateRegionalTax(
  municipality: string,
  provinceCode: string,
  guests: number,
  childGuests: number,
  nights: number
): { totalTax: number; taxableGuests: number; taxableNights: number; rate: number; exemptions: string[] } {
  const config = getMunicipalityConfig(municipality, provinceCode);
  if (!config || !config.isActive) {
    return { totalTax: 0, taxableGuests: 0, taxableNights: 0, rate: 0, exemptions: [] };
  }

  const taxableGuests = Math.max(0, guests - childGuests);
  const taxableNights = Math.min(nights, config.taxMaxNights);
  const totalTax = Math.round(taxableGuests * taxableNights * config.taxRatePerPerson * 100) / 100;

  return {
    totalTax,
    taxableGuests,
    taxableNights,
    rate: config.taxRatePerPerson,
    exemptions: config.taxExemptions.map(e => e.description),
  };
}

export function validateCIN(cin: string, provinceCode: string): { valid: boolean; message: string } {
  const region = getRegionByProvince(provinceCode);
  if (!region) {
    return { valid: false, message: `Provincia ${provinceCode} non supportata` };
  }

  const pattern = new RegExp(region.cinValidationPattern);
  if (pattern.test(cin)) {
    return { valid: true, message: "CIN valido" };
  }
  return { valid: false, message: `Formato CIN non valido per ${region.provinceName}` };
}

export function runComplianceCheck(
  municipality: string,
  provinceCode: string,
  propertyData: {
    hasCin: boolean;
    cinCode?: string;
    hasAlloggiatiCredentials: boolean;
    hasTaxRegistration: boolean;
    hasIstatSetup: boolean;
    safetyChecklistComplete: boolean;
  }
): ComplianceCheckResult {
  const checks: ComplianceCheck[] = [];
  const recommendations: string[] = [];
  const config = getMunicipalityConfig(municipality, provinceCode);

  // CIN check
  if (propertyData.hasCin && propertyData.cinCode) {
    const cinResult = validateCIN(propertyData.cinCode, provinceCode);
    checks.push({
      name: "Codice CIN",
      status: cinResult.valid ? "pass" : "fail",
      message: cinResult.message,
      severity: cinResult.valid ? "info" : "critical",
    });
  } else {
    checks.push({
      name: "Codice CIN",
      status: "fail",
      message: "CIN non registrato",
      severity: "critical",
    });
    recommendations.push("Registra il codice CIN presso il portale BDSR");
  }

  // Alloggiati Web
  checks.push({
    name: "Alloggiati Web",
    status: propertyData.hasAlloggiatiCredentials ? "pass" : "fail",
    message: propertyData.hasAlloggiatiCredentials
      ? "Credenziali configurate"
      : "Credenziali non configurate",
    severity: propertyData.hasAlloggiatiCredentials ? "info" : "critical",
  });
  if (!propertyData.hasAlloggiatiCredentials) {
    recommendations.push("Configura le credenziali Alloggiati Web della Questura");
  }

  // Tax registration
  checks.push({
    name: "Tassa di Soggiorno",
    status: propertyData.hasTaxRegistration ? "pass" : "warning",
    message: propertyData.hasTaxRegistration
      ? `Registrato - Tariffa: €${config?.taxRatePerPerson ?? "N/A"}/persona/notte`
      : "Non registrato per la riscossione",
    severity: propertyData.hasTaxRegistration ? "info" : "warning",
  });

  // ISTAT
  checks.push({
    name: "Reportistica ISTAT",
    status: propertyData.hasIstatSetup ? "pass" : "warning",
    message: propertyData.hasIstatSetup ? "Configurato" : "Non configurato",
    severity: propertyData.hasIstatSetup ? "info" : "warning",
  });

  // Safety
  checks.push({
    name: "Checklist Sicurezza",
    status: propertyData.safetyChecklistComplete ? "pass" : "warning",
    message: propertyData.safetyChecklistComplete ? "Completata" : "Incompleta",
    severity: propertyData.safetyChecklistComplete ? "info" : "warning",
  });

  const passCount = checks.filter(c => c.status === "pass").length;
  const score = Math.round((passCount / checks.length) * 100);

  return {
    compliant: checks.every(c => c.status !== "fail"),
    checks,
    score,
    recommendations,
  };
}

export function getAllMunicipalities(): Array<{ name: string; province: string; rate: number }> {
  const result: Array<{ name: string; province: string; rate: number }> = [];
  for (const region of COMPLIANCE_REGIONS) {
    for (const mun of region.municipalities) {
      if (mun.isActive) {
        result.push({
          name: mun.name,
          province: region.provinceCode,
          rate: mun.taxRatePerPerson,
        });
      }
    }
  }
  return result.sort((a, b) => a.name.localeCompare(b.name));
}
