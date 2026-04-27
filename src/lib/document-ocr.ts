// Feature 36: Document OCR & Guest Identity Verification
// Pipeline: upload → OCR extraction → structured data → Alloggiati pre-fill → approval

export type DocumentType = 'passport' | 'id_card' | 'driving_license';
export type VerificationStatus = 'pending' | 'processing' | 'extracted' | 'verified' | 'rejected' | 'expired';

export interface OcrExtractedData {
  documentType: DocumentType;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  placeOfBirth: string;
  nationality: string;
  documentNumber: string;
  issuedBy: string;
  issueDate: string;
  expiryDate: string;
  sex: 'M' | 'F' | '';
  confidence: number; // 0-1 overall confidence
  fieldConfidences: Record<string, number>;
  rawText: string;
}

export interface DocumentVerification {
  id: string;
  bookingId: string;
  guestName: string;
  documentType: DocumentType;
  status: VerificationStatus;
  uploadedAt: string;
  processedAt?: string;
  verifiedAt?: string;
  extractedData?: OcrExtractedData;
  alloggiatiPrefilled: boolean;
  hostNotes?: string;
  expiryWarning?: string;
}

export interface AlloggiatiPrefillData {
  surname: string;
  name: string;
  sex: 'M' | 'F';
  dateOfBirth: string;
  placeOfBirth: string;
  provinceOfBirth: string;
  countryOfBirth: string;
  citizenship: string;
  documentType: DocumentType;
  documentNumber: string;
  documentIssuedBy: string;
}

// Document type patterns for Italian documents
const DOCUMENT_PATTERNS = {
  passport: {
    numberPattern: /[A-Z]{2}\d{7}/,
    mrzPattern: /P<[A-Z]{3}[A-Z<]+/,
    description: 'Passaporto',
  },
  id_card: {
    numberPattern: /[A-Z]{2}\d{5}[A-Z]{2}|C[A-Z]\d{5}[A-Z]{2}/,
    mrzPattern: /I[DT][A-Z]{3}/,
    description: 'Carta d\'Identità',
  },
  driving_license: {
    numberPattern: /[A-Z]{2}\d{7}[A-Z]/,
    mrzPattern: null,
    description: 'Patente di Guida',
  },
};

// Simulated OCR engine (in production: Tesseract.js or Google Vision API)
export async function processDocumentOcr(
  _imageData: string, // base64 or URL
  documentType: DocumentType
): Promise<OcrExtractedData> {
  // Simulate processing delay
  await new Promise(resolve => setTimeout(resolve, 100));

  // In production, this would call Tesseract.js or Google Cloud Vision API
  // For now, return a template with empty fields for the user to fill/correct
  const result: OcrExtractedData = {
    documentType,
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    placeOfBirth: '',
    nationality: '',
    documentNumber: '',
    issuedBy: '',
    issueDate: '',
    expiryDate: '',
    sex: '',
    confidence: 0,
    fieldConfidences: {},
    rawText: `[OCR in modalità simulata — integra Tesseract.js o Google Vision per l'estrazione reale]`,
  };

  return result;
}

// Validate extracted data
export function validateExtractedData(data: OcrExtractedData): {
  valid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!data.firstName) errors.push('Nome mancante');
  if (!data.lastName) errors.push('Cognome mancante');
  if (!data.dateOfBirth) errors.push('Data di nascita mancante');
  if (!data.documentNumber) errors.push('Numero documento mancante');
  if (!data.nationality) errors.push('Nazionalità mancante');

  // Validate document number format
  const pattern = DOCUMENT_PATTERNS[data.documentType];
  if (data.documentNumber && pattern?.numberPattern && !pattern.numberPattern.test(data.documentNumber)) {
    warnings.push(`Formato numero documento potrebbe non essere corretto per ${pattern.description}`);
  }

  // Check expiry
  if (data.expiryDate) {
    const expiry = new Date(data.expiryDate);
    const now = new Date();
    if (expiry < now) {
      errors.push('Documento scaduto');
    } else if (expiry < new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000)) {
      warnings.push('Documento in scadenza entro 90 giorni');
    }
  }

  // Low confidence warning
  if (data.confidence > 0 && data.confidence < 0.7) {
    warnings.push(`Confidenza OCR bassa (${Math.round(data.confidence * 100)}%) — verifica manuale consigliata`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

// Convert OCR data to Alloggiati Web format
export function convertToAlloggiatiFormat(data: OcrExtractedData): AlloggiatiPrefillData | null {
  if (!data.firstName || !data.lastName || !data.documentNumber) {
    return null;
  }

  return {
    surname: data.lastName.toUpperCase(),
    name: data.firstName.toUpperCase(),
    sex: data.sex || 'M',
    dateOfBirth: data.dateOfBirth,
    placeOfBirth: data.placeOfBirth.toUpperCase(),
    provinceOfBirth: '', // Needs manual input or lookup
    countryOfBirth: data.nationality === 'IT' ? 'ITALIA' : data.nationality,
    citizenship: data.nationality,
    documentType: data.documentType,
    documentNumber: data.documentNumber.toUpperCase(),
    documentIssuedBy: data.issuedBy.toUpperCase(),
  };
}

// GDPR-compliant document retention
export function calculateRetentionDeadline(checkOutDate: string): {
  retentionEndDate: string;
  daysRemaining: number;
} {
  // Italian law requires retention for 5 years after checkout
  const checkout = new Date(checkOutDate);
  const retentionEnd = new Date(checkout);
  retentionEnd.setFullYear(retentionEnd.getFullYear() + 5);

  const now = new Date();
  const daysRemaining = Math.ceil(
    (retentionEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  );

  return {
    retentionEndDate: retentionEnd.toISOString().split('T')[0],
    daysRemaining: Math.max(0, daysRemaining),
  };
}

// Document type detection from text content
export function detectDocumentType(text: string): DocumentType {
  const upper = text.toUpperCase();
  if (upper.includes('PASSPORT') || upper.includes('PASSAPORTO') || upper.includes('P<')) {
    return 'passport';
  }
  if (upper.includes('IDENTITY') || upper.includes('IDENTITÀ') || upper.includes('CARTA')) {
    return 'id_card';
  }
  if (upper.includes('DRIVING') || upper.includes('PATENTE') || upper.includes('LICENSE')) {
    return 'driving_license';
  }
  return 'id_card'; // default
}

export function getDocumentTypeLabel(type: DocumentType): string {
  return DOCUMENT_PATTERNS[type]?.description ?? type;
}

export function getVerificationStatusLabel(status: VerificationStatus): string {
  const labels: Record<VerificationStatus, string> = {
    pending: 'In attesa',
    processing: 'In elaborazione',
    extracted: 'Dati estratti',
    verified: 'Verificato',
    rejected: 'Rifiutato',
    expired: 'Scaduto',
  };
  return labels[status];
}
