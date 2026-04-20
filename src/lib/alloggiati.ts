// Feature 3: Alloggiati Web Auto-Filing Service
// Automation service for Italian police registration (questura)

export type FilingStatus = "Da inviare" | "Programmato" | "In corso" | "Inviato" | "Errore";

export interface AlloggiatiGuestData {
  surname: string;
  name: string;
  sex: "M" | "F";
  dateOfBirth: string;
  placeOfBirth: string;
  provinceOfBirth: string;
  countryOfBirth: string;
  citizenship: string;
  documentType: "passport" | "id_card" | "driving_license";
  documentNumber: string;
  documentIssuedBy: string;
}

export interface AlloggiatiSubmission {
  id: string;
  bookingId: string;
  propertyId: string;
  guests: AlloggiatiGuestData[];
  checkInDate: string;
  status: FilingStatus;
  submittedAt?: string;
  receiptId?: string;
  errorMessage?: string;
  retryCount: number;
}

export interface FilingResult {
  success: boolean;
  receiptId?: string;
  errorMessage?: string;
  submittedAt?: string;
}

/**
 * Validate guest data before submission
 */
export function validateGuestData(guest: AlloggiatiGuestData): string[] {
  const errors: string[] = [];

  if (!guest.surname?.trim()) errors.push("Cognome obbligatorio");
  if (!guest.name?.trim()) errors.push("Nome obbligatorio");
  if (!guest.dateOfBirth) errors.push("Data di nascita obbligatoria");
  if (!guest.placeOfBirth?.trim()) errors.push("Luogo di nascita obbligatorio");
  if (!guest.citizenship?.trim()) errors.push("Cittadinanza obbligatoria");
  if (!guest.documentType) errors.push("Tipo documento obbligatorio");
  if (!guest.documentNumber?.trim()) errors.push("Numero documento obbligatorio");

  // Validate date format
  if (guest.dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(guest.dateOfBirth)) {
    errors.push("Formato data di nascita non valido (YYYY-MM-DD)");
  }

  // Validate document number format
  if (guest.documentNumber && guest.documentNumber.length < 5) {
    errors.push("Numero documento troppo corto");
  }

  return errors;
}

/**
 * Prepare submission data for the Alloggiati Web portal
 * In production, this would interface with Playwright/Puppeteer automation
 */
export function prepareSubmission(
  bookingId: string,
  propertyId: string,
  guests: AlloggiatiGuestData[],
  checkInDate: string
): AlloggiatiSubmission {
  return {
    id: `allog-${Date.now()}`,
    bookingId,
    propertyId,
    guests,
    checkInDate,
    status: "Programmato",
    retryCount: 0,
  };
}

/**
 * Simulate filing with Alloggiati Web portal
 * In production, this would use Playwright to automate the actual portal
 */
export async function submitToAlloggiatiWeb(
  submission: AlloggiatiSubmission
): Promise<FilingResult> {
  // Validate all guests before submission
  for (const guest of submission.guests) {
    const errors = validateGuestData(guest);
    if (errors.length > 0) {
      return {
        success: false,
        errorMessage: `Dati ospite ${guest.surname} non validi: ${errors.join(", ")}`,
      };
    }
  }

  // In production: Playwright automation would happen here
  // For now, simulate successful submission
  const receiptId = `RIC-${Date.now().toString(36).toUpperCase()}`;

  return {
    success: true,
    receiptId,
    submittedAt: new Date().toISOString(),
  };
}

/**
 * Get the deadline for filing (24 hours after check-in)
 */
export function getFilingDeadline(checkInDate: string): Date {
  const deadline = new Date(checkInDate);
  deadline.setHours(deadline.getHours() + 24);
  return deadline;
}

/**
 * Check if a filing is overdue
 */
export function isFilingOverdue(checkInDate: string, status: FilingStatus): boolean {
  if (status === "Inviato") return false;
  const deadline = getFilingDeadline(checkInDate);
  return new Date() > deadline;
}

/**
 * Get status badge color for UI
 */
export function getFilingStatusColor(status: FilingStatus): string {
  const colors: Record<FilingStatus, string> = {
    "Da inviare": "bg-amber-50 text-amber-700",
    "Programmato": "bg-blue-50 text-blue-700",
    "In corso": "bg-indigo-50 text-indigo-700",
    "Inviato": "bg-emerald-50 text-emerald-700",
    "Errore": "bg-rose-50 text-rose-700",
  };
  return colors[status];
}

/**
 * Extract guest data from OCR results (simulated)
 * In production, would use Tesseract or Google Vision API
 */
export function extractFromOCR(ocrText: string): Partial<AlloggiatiGuestData> {
  // Simplified OCR extraction — production would use ML models
  const lines = ocrText.split("\n").map((l) => l.trim()).filter(Boolean);

  return {
    surname: lines[0] || "",
    name: lines[1] || "",
    documentNumber: lines.find((l) => /^[A-Z]{2}\d{7}/.test(l)) || "",
  };
}
