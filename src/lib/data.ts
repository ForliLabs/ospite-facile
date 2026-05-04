// @deprecated — Use src/lib/live-data.ts for Prisma-backed queries instead.
// This module contains legacy in-memory sample data and will be removed in a future release.
import { InMemoryStore } from "@/lib/db";

export type PropertyStatus = "occupato" | "libero" | "pulizia";
export type ChannelName = "Airbnb" | "Booking.com" | "Sito diretto";
export type DocumentStatus = "Ricevuti" | "Da verificare" | "Mancanti";
export type FilingStatus = "Inviato" | "Da inviare" | "Programmato";
export type CheckInStatus =
  | "Confermato"
  | "Self check-in inviato"
  | "In attesa documenti";

export interface Property {
  id: string;
  name: string;
  address: string;
  city: string;
  province: string;
  status: PropertyStatus;
  nextGuest: string;
  nightlyRate: number;
  occupancyRate: number;
  monthlyRevenue: number;
  description: string;
  channels: { name: ChannelName; active: boolean }[];
  pricing: {
    baseRate: number;
    weekendRate: number;
    minNights: number;
    cleaningFee: number;
    smartPricing: string;
  };
  complianceChecklist: { label: string; completed: boolean }[];
  photos: string[];
}

export interface Booking {
  id: string;
  propertyId: string;
  guestName: string;
  startDate: string;
  endDate: string;
  channel: ChannelName;
  checkInTime: string;
  checkoutTime: string;
  checkInStatus: CheckInStatus;
  documents: DocumentStatus;
  alloggiatiStatus: FilingStatus;
  tassaDiSoggiornoStatus: "Incassata" | "Da riscuotere";
  totalAmount: number;
  guests: number;
  communicationLog: { timestamp: string; note: string }[];
}

export interface PropertyCompliance {
  id: string;
  propertyId: string;
  cinCode: string;
  cinStatus: "Registrato" | "In verifica";
  tassaDiSoggiornoRiscossa: number;
  tassaDiSoggiornoDaVersare: number;
  tassaScadenza: string;
  istatStatus: "Inviato" | "Da inviare";
  safetyChecklist: { label: string; completed: boolean }[];
}

export interface Cleaner {
  id: string;
  name: string;
  phone: string;
  email: string;
  assignments: string[];
}

export const properties: Property[] = [
  {
    id: "centro-storico",
    name: "Appartamento Centro Storico",
    address: "Via delle Torri 18, Forlì",
    city: "Forlì",
    province: "FC",
    status: "occupato",
    nextGuest: "Giulia Rossi",
    nightlyRate: 92,
    occupancyRate: 84,
    monthlyRevenue: 2840,
    description:
      "Trilocale elegante nel cuore di Forlì, ideale per ospiti business e soggiorni culturali vicino a Piazza Saffi.",
    channels: [
      { name: "Airbnb", active: true },
      { name: "Booking.com", active: true },
      { name: "Sito diretto", active: true },
    ],
    pricing: {
      baseRate: 92,
      weekendRate: 108,
      minNights: 2,
      cleaningFee: 35,
      smartPricing: "+12% nei weekend ed eventi fieristici",
    },
    complianceChecklist: [
      { label: "CIN registrato", completed: true },
      { label: "Alloggiati Web attivo", completed: true },
      { label: "Kit emergenza esposto", completed: true },
      { label: "Registro tassa di soggiorno aggiornato", completed: true },
    ],
    photos: ["Soggiorno luminoso", "Camera matrimoniale", "Cucina attrezzata"],
  },
  {
    id: "bilocale-stazione",
    name: "Bilocale Stazione",
    address: "Viale della Libertà 42, Forlì",
    city: "Forlì",
    province: "FC",
    status: "pulizia",
    nextGuest: "Thomas Weber",
    nightlyRate: 74,
    occupancyRate: 71,
    monthlyRevenue: 1960,
    description:
      "Bilocale pratico per soggiorni brevi con self check-in, perfetto per chi arriva in treno o per trasferte veloci.",
    channels: [
      { name: "Airbnb", active: true },
      { name: "Booking.com", active: true },
      { name: "Sito diretto", active: true },
    ],
    pricing: {
      baseRate: 74,
      weekendRate: 86,
      minNights: 1,
      cleaningFee: 28,
      smartPricing: "+8% nelle giornate di alta domanda",
    },
    complianceChecklist: [
      { label: "CIN registrato", completed: true },
      { label: "Alloggiati Web attivo", completed: true },
      { label: "Estintore revisionato", completed: true },
      { label: "Promemoria ISTAT mensile", completed: false },
    ],
    photos: ["Ingresso smart lock", "Zona living", "Bagno rinnovato"],
  },
  {
    id: "casa-collina-bertinoro",
    name: "Casa Collina Bertinoro",
    address: "Via Cellaimo 7, Bertinoro (FC)",
    city: "Bertinoro",
    province: "FC",
    status: "libero",
    nextGuest: "Elena Bianchi",
    nightlyRate: 118,
    occupancyRate: 63,
    monthlyRevenue: 2430,
    description:
      "Casa indipendente sulle colline di Bertinoro con vista panoramica, richiesta da famiglie e gruppi per weekend lenti.",
    channels: [
      { name: "Airbnb", active: true },
      { name: "Booking.com", active: true },
      { name: "Sito diretto", active: true },
    ],
    pricing: {
      baseRate: 118,
      weekendRate: 138,
      minNights: 2,
      cleaningFee: 48,
      smartPricing: "+15% per ponti e prenotazioni last minute premium",
    },
    complianceChecklist: [
      { label: "CIN registrato", completed: true },
      { label: "Alloggiati Web attivo", completed: false },
      { label: "Numeri emergenza esposti", completed: true },
      { label: "Rilevatore CO verificato", completed: true },
    ],
    photos: ["Vista sulle colline", "Portico esterno", "Camera family"],
  },
];

export const bookings: Booking[] = [
  {
    id: "bk-001",
    propertyId: "centro-storico",
    guestName: "Giulia Rossi",
    startDate: "2026-05-13",
    endDate: "2026-05-16",
    channel: "Airbnb",
    checkInTime: "15:00",
    checkoutTime: "10:00",
    checkInStatus: "Confermato",
    documents: "Ricevuti",
    alloggiatiStatus: "Inviato",
    tassaDiSoggiornoStatus: "Incassata",
    totalAmount: 312,
    guests: 2,
    communicationLog: [
      { timestamp: "12 mag · 18:20", note: "Messaggio di benvenuto inviato con guida parcheggio." },
      { timestamp: "13 mag · 09:10", note: "Confermata fascia oraria di arrivo alle 17:30." },
    ],
  },
  {
    id: "bk-002",
    propertyId: "bilocale-stazione",
    guestName: "Thomas Weber",
    startDate: "2026-05-13",
    endDate: "2026-05-15",
    channel: "Booking.com",
    checkInTime: "16:30",
    checkoutTime: "10:30",
    checkInStatus: "Self check-in inviato",
    documents: "Da verificare",
    alloggiatiStatus: "Programmato",
    tassaDiSoggiornoStatus: "Da riscuotere",
    totalAmount: 176,
    guests: 1,
    communicationLog: [
      { timestamp: "12 mag · 20:05", note: "Inviato codice smart lock e video tutorial accesso." },
      { timestamp: "13 mag · 08:45", note: "Richiesta foto documento prima dell'arrivo." },
    ],
  },
  {
    id: "bk-003",
    propertyId: "casa-collina-bertinoro",
    guestName: "Elena Bianchi",
    startDate: "2026-05-15",
    endDate: "2026-05-18",
    channel: "Sito diretto",
    checkInTime: "15:30",
    checkoutTime: "10:00",
    checkInStatus: "Confermato",
    documents: "Ricevuti",
    alloggiatiStatus: "Da inviare",
    tassaDiSoggiornoStatus: "Da riscuotere",
    totalAmount: 468,
    guests: 4,
    communicationLog: [
      { timestamp: "11 mag · 16:00", note: "Ricevuto acconto e inviata conferma prenotazione diretta." },
      { timestamp: "13 mag · 11:30", note: "Condivisa guida casa e contatto assistenza locale." },
    ],
  },
  {
    id: "bk-004",
    propertyId: "centro-storico",
    guestName: "Marco De Santis",
    startDate: "2026-05-18",
    endDate: "2026-05-21",
    channel: "Airbnb",
    checkInTime: "14:30",
    checkoutTime: "10:00",
    checkInStatus: "In attesa documenti",
    documents: "Mancanti",
    alloggiatiStatus: "Da inviare",
    tassaDiSoggiornoStatus: "Da riscuotere",
    totalAmount: 348,
    guests: 2,
    communicationLog: [
      { timestamp: "12 mag · 12:50", note: "Prenotazione confermata, inviato modulo registrazione ospiti." },
    ],
  },
  {
    id: "bk-005",
    propertyId: "bilocale-stazione",
    guestName: "Sofia Neri",
    startDate: "2026-05-20",
    endDate: "2026-05-23",
    channel: "Booking.com",
    checkInTime: "17:00",
    checkoutTime: "10:00",
    checkInStatus: "Confermato",
    documents: "Ricevuti",
    alloggiatiStatus: "Programmato",
    tassaDiSoggiornoStatus: "Da riscuotere",
    totalAmount: 248,
    guests: 2,
    communicationLog: [
      { timestamp: "13 mag · 10:00", note: "Ospite interessata al late check-out, risposta inviata." },
    ],
  },
];

export const complianceByProperty: PropertyCompliance[] = [
  {
    id: "comp-centro",
    propertyId: "centro-storico",
    cinCode: "IT040012C2F4L8P9Q",
    cinStatus: "Registrato",
    tassaDiSoggiornoRiscossa: 126,
    tassaDiSoggiornoDaVersare: 24,
    tassaScadenza: "16 mag",
    istatStatus: "Inviato",
    safetyChecklist: [
      { label: "Estintore presente", completed: true },
      { label: "Rilevatore CO attivo", completed: true },
      { label: "Numeri emergenza esposti", completed: true },
    ],
  },
  {
    id: "comp-stazione",
    propertyId: "bilocale-stazione",
    cinCode: "IT040012C7N1R5T2V",
    cinStatus: "Registrato",
    tassaDiSoggiornoRiscossa: 84,
    tassaDiSoggiornoDaVersare: 18,
    tassaScadenza: "18 mag",
    istatStatus: "Da inviare",
    safetyChecklist: [
      { label: "Estintore presente", completed: true },
      { label: "Rilevatore CO attivo", completed: false },
      { label: "Numeri emergenza esposti", completed: true },
    ],
  },
  {
    id: "comp-collina",
    propertyId: "casa-collina-bertinoro",
    cinCode: "IT040005C8Z2M4K6R",
    cinStatus: "Registrato",
    tassaDiSoggiornoRiscossa: 60,
    tassaDiSoggiornoDaVersare: 32,
    tassaScadenza: "20 mag",
    istatStatus: "Inviato",
    safetyChecklist: [
      { label: "Estintore presente", completed: true },
      { label: "Rilevatore CO attivo", completed: true },
      { label: "Numeri emergenza esposti", completed: true },
    ],
  },
];

export const cleaners: Cleaner[] = [
  {
    id: "cleaner-marta",
    name: "Marta Casadei",
    phone: "+39 347 555 0184",
    email: "marta@pulitoforli.it",
    assignments: ["Appartamento Centro Storico", "Bilocale Stazione"],
  },
  {
    id: "cleaner-luca",
    name: "Luca Monti",
    phone: "+39 348 555 0241",
    email: "luca@cleanhill.it",
    assignments: ["Casa Collina Bertinoro"],
  },
];

export const propertyStore = new InMemoryStore<Property>();
export const bookingStore = new InMemoryStore<Booking>();

propertyStore.seed(properties);
bookingStore.seed(bookings);

export function getPropertyById(id: string) {
  return properties.find((property) => property.id === id);
}

export function getComplianceByPropertyId(propertyId: string) {
  return complianceByProperty.find((item) => item.propertyId === propertyId);
}

export function getBookingsByPropertyId(propertyId: string) {
  return bookings.filter((booking) => booking.propertyId === propertyId);
}

export function getPropertyName(propertyId: string) {
  return getPropertyById(propertyId)?.name ?? propertyId;
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
  }).format(new Date(value));
}

export function getDashboardStats() {
  const occupiedProperties = properties.filter((property) => property.status === "occupato").length;
  const checkInsToday = bookings.filter((booking) => booking.startDate === "2026-05-13").length;
  const occupancyAverage = Math.round(
    properties.reduce((total, property) => total + property.occupancyRate, 0) / properties.length
  );
  const revenueMonth = properties.reduce((total, property) => total + property.monthlyRevenue, 0);

  return {
    activeProperties: properties.length,
    checkInsToday,
    occupancyAverage,
    revenueMonth,
    occupiedProperties,
  };
}

export function getUpcomingCheckIns() {
  return bookings.slice(0, 3);
}

export function getUpcomingCheckOuts() {
  return bookings
    .slice()
    .sort((a, b) => a.endDate.localeCompare(b.endDate))
    .slice(0, 3);
}

export function getCalendarOverview() {
  const days = [
    "13 mag",
    "14 mag",
    "15 mag",
    "16 mag",
    "17 mag",
    "18 mag",
    "19 mag",
    "20 mag",
    "21 mag",
    "22 mag",
  ];

  return properties.map((property) => ({
    propertyId: property.id,
    propertyName: property.name,
    days: days.map((label, index) => {
      const dayValue = `2026-05-${String(13 + index).padStart(2, "0")}`;
      const activeBooking = bookings.find(
        (booking) =>
          booking.propertyId === property.id &&
          booking.startDate <= dayValue &&
          booking.endDate > dayValue
      );

      return {
        label,
        occupied: Boolean(activeBooking),
        guestName: activeBooking?.guestName,
      };
    }),
  }));
}

export function getCleaningSchedule() {
  return [
    {
      id: "cl-001",
      propertyId: "bilocale-stazione",
      checkoutTime: "10:30",
      cleanerId: "cleaner-marta",
      checklist: ["Cambio biancheria", "Rifornimento kit bagno", "Controllo smart lock"],
    },
    {
      id: "cl-002",
      propertyId: "centro-storico",
      checkoutTime: "10:00",
      cleanerId: "cleaner-marta",
      checklist: ["Lavaggio stoviglie", "Set fotografico rapido", "Controllo minibar"],
    },
    {
      id: "cl-003",
      propertyId: "casa-collina-bertinoro",
      checkoutTime: "10:00",
      cleanerId: "cleaner-luca",
      checklist: ["Riordino portico", "Check barbecue", "Ripristino welcome kit"],
    },
  ];
}
