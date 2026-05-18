import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { hashPassword } from "../src/lib/security";
import { DEFAULT_TAX_RULES } from "../src/lib/tax-calculator";
import { ROMAGNA_EVENTS } from "../src/lib/pricing-engine";
import { DEFAULT_TEMPLATES } from "../src/lib/communication";

const adapter = new PrismaBetterSqlite3({ url: "file:dev.db" });
const prisma = new PrismaClient({ adapter });

function utcDate(year: number, month: number, day: number, hour = 12) {
  return new Date(Date.UTC(year, month, day, hour, 0, 0, 0));
}

function toDateStr(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function addMonths(base: Date, months: number): Date {
  const d = new Date(base);
  d.setUTCMonth(d.getUTCMonth() + months, 1);
  return d;
}

function startOfMonth(date: Date) {
  return utcDate(date.getUTCFullYear(), date.getUTCMonth(), 1);
}

function endOfMonth(date: Date) {
  return utcDate(date.getUTCFullYear(), date.getUTCMonth() + 1, 0);
}

function monthKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function daysInMonth(date: Date) {
  return endOfMonth(date).getUTCDate();
}

function nightsBetween(startDate: string, endDate: string) {
  return Math.round((Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / (1000 * 60 * 60 * 24));
}

function overlapNights(startA: string, endA: string, startB: string, endB: string) {
  const start = Math.max(Date.parse(`${startA}T00:00:00Z`), Date.parse(`${startB}T00:00:00Z`));
  const end = Math.min(Date.parse(`${endA}T00:00:00Z`), Date.parse(`${endB}T00:00:00Z`));
  return Math.max(0, Math.round((end - start) / (1000 * 60 * 60 * 24)));
}

function round(value: number, decimals = 2) {
  return Number(value.toFixed(decimals));
}

type HostSeed = {
  id: string;
  email: string;
  name: string;
  phone: string;
  city: string;
  partitaIva: string;
  codiceFiscale: string;
  address: string;
};

type PropertySeed = {
  id: string;
  hostId: string;
  name: string;
  address: string;
  city: string;
  province: string;
  description: string;
  status: string;
  nightlyRate: number;
  weekendRate: number;
  minNights: number;
  cleaningFee: number;
  smartPricing: string;
  occupancyRate: number;
  monthlyRevenue: number;
  cinCode: string;
  cinStatus: string;
  istatStatus: string;
  photos: string[];
  channels: Array<{ name: string; active: boolean }>;
  bookingSite: {
    slug: string;
    heroTitle: string;
    heroSubtitle: string;
    primaryColor: string;
    contactEmail: string;
    contactPhone: string;
    seoTitle: string;
    seoDescription: string;
    galleryPhotos: string[];
    amenities: string[];
    houseRules: string;
  };
  knowledgeBase: {
    houseRules: string;
    checkInInstructions: string;
    localRecommendations: string;
    amenityDetails: string;
    faqPairs: Array<{ question: string; answer: string }>;
    customContext: string;
  };
  accommodationType: string;
  municipalityTax: { municipality: string; rate: number };
};

type GuestSeed = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  documentType: string;
  documentNumber: string;
  nationality: string;
  dateOfBirth: string;
  placeOfBirth: string;
};

const hosts: HostSeed[] = [
  {
    id: "user-marco-bianchi",
    email: "marco.bianchi@ospitefacile.it",
    name: "Marco Bianchi",
    phone: "+39 338 410 2211",
    city: "Rimini",
    partitaIva: "04125610406",
    codiceFiscale: "BNCMRC84M15H294Q",
    address: "Viale Vespucci 81, Rimini",
  },
  {
    id: "user-elena-rossi",
    email: "elena.rossi@ospitefacile.it",
    name: "Elena Rossi",
    phone: "+39 335 672 8841",
    city: "Forlì",
    partitaIva: "04213890401",
    codiceFiscale: "RSSLNE88D58D704Z",
    address: "Corso della Repubblica 104, Forlì",
  },
];

const properties: PropertySeed[] = [
  {
    id: "suite-marina-rimini",
    hostId: "user-marco-bianchi",
    name: "Suite Marina Rimini",
    address: "Viale Tripoli 28, Rimini",
    city: "Rimini",
    province: "RN",
    description: "Appartamento moderno a 250 metri dal mare con balcone, smart TV e doppia postazione lavoro. Ideale per coppie e soggiorni business sul lungomare.",
    status: "occupato",
    nightlyRate: 142,
    weekendRate: 168,
    minNights: 2,
    cleaningFee: 52,
    smartPricing: "+18% in alta stagione, +12% durante eventi congressuali a Rimini Fiera",
    occupancyRate: 82,
    monthlyRevenue: 4180,
    cinCode: "IT099014C2R8M6P4Q",
    cinStatus: "Registrato",
    istatStatus: "Inviato",
    photos: ["Balcone vista mare", "Living open space", "Camera queen con testiera in lino", "Bagno con doccia walk-in"],
    channels: [{ name: "Airbnb", active: true }, { name: "Booking.com", active: true }, { name: "Direct", active: true }],
    bookingSite: {
      slug: "suite-marina-rimini",
      heroTitle: "Suite Marina Rimini",
      heroSubtitle: "Un appartamento elegante tra mare, centro e Palacongressi",
      primaryColor: "#0f766e",
      contactEmail: "booking@suitemarinarimini.it",
      contactPhone: "+39 338 410 2211",
      seoTitle: "Suite Marina Rimini | Appartamento vicino al mare",
      seoDescription: "Bilocale premium sul lungomare di Rimini con self check-in, Wi‑Fi veloce e parcheggio convenzionato.",
      galleryPhotos: ["Balcone tramonto", "Dettaglio cucina in quarzo", "Self check-in con tastierino", "Zona pranzo luminosa"],
      amenities: ["Wi‑Fi 500 Mbps", "Aria condizionata", "Ascensore", "Nespresso", "Smart lock", "Parcheggio convenzionato"],
      houseRules: "Check-in dalle 15:00 alle 22:00. Vietato fumare. No party. Silenzio dopo le 23:00. Animali non ammessi.",
    },
    knowledgeBase: {
      houseRules: "Silenzio condominiale 23:00-8:00, differenziare i rifiuti, usare i teli mare dedicati solo in spiaggia.",
      checkInInstructions: "Il tastierino smart lock si trova a destra del portone. Inserire il PIN ricevuto e premere il tasto con il lucchetto.",
      localRecommendations: "Bagno 26 a 4 minuti, Mercato Coperto centrale a 12 minuti, aperitivo consigliato a Borgo San Giuliano.",
      amenityDetails: "Condizionatore dual split, lavatrice slim, set cortesia premium e ombrellone incluso in convenzione.",
      faqPairs: [
        { question: "Dove si parcheggia?", answer: "Nel parcheggio convenzionato in via Lagomaggio con ticket già incluso nel soggiorno." },
        { question: "È possibile late check-out?", answer: "Sì, fino alle 12:00 su disponibilità con supplemento di 25 €." },
      ],
      customContext: "Molti ospiti arrivano per fiere e congressi: evidenziare sempre i tempi per il Palacongressi e la fermata Metromare.",
    },
    accommodationType: "appartamento",
    municipalityTax: { municipality: "Rimini", rate: 3 },
  },
  {
    id: "villa-darsena-riccione",
    hostId: "user-marco-bianchi",
    name: "Villa Darsena Riccione",
    address: "Viale Milano 72, Riccione",
    city: "Riccione",
    province: "RN",
    description: "Villa indipendente con giardino, mini spa privata e barbecue a pochi passi dal porto canale di Riccione. Perfetta per famiglie e gruppi.",
    status: "libero",
    nightlyRate: 320,
    weekendRate: 390,
    minNights: 3,
    cleaningFee: 110,
    smartPricing: "+22% da giugno a settembre, +15% per Notte Rosa e ponti primaverili",
    occupancyRate: 76,
    monthlyRevenue: 6940,
    cinCode: "IT099013C6X9T2V1M",
    cinStatus: "Registrato",
    istatStatus: "Inviato",
    photos: ["Giardino con ulivo secolare", "Zona living con camino", "Camera master con terrazza", "Spa privata con sauna"],
    channels: [{ name: "Airbnb", active: true }, { name: "Booking.com", active: true }, { name: "Direct", active: true }],
    bookingSite: {
      slug: "villa-darsena-riccione",
      heroTitle: "Villa Darsena Riccione",
      heroSubtitle: "Spazio, privacy e mare a due passi dal porto",
      primaryColor: "#be123c",
      contactEmail: "hello@villadarsenariccione.it",
      contactPhone: "+39 338 410 2211",
      seoTitle: "Villa Darsena Riccione | Villa con giardino e spa privata",
      seoDescription: "Villa premium per vacanze a Riccione con 4 camere, spa privata e giardino attrezzato.",
      galleryPhotos: ["Aperitivo in giardino", "Sauna finlandese", "Tavolo outdoor da 10 posti", "Camere family con letti queen"],
      amenities: ["Spa privata", "Giardino", "Barbecue", "Parcheggio interno", "Lavanderia", "Wi‑Fi mesh"],
      houseRules: "Check-in dalle 16:00. No party. Cauzione 500 €. Animali ammessi solo previa approvazione. Vietato musica alta in giardino dopo le 22:30.",
    },
    knowledgeBase: {
      houseRules: "Usare la copertura della mini piscina dopo le 20:00, raccolta porta a porta il martedì e venerdì, spegnere sauna dopo l'uso.",
      checkInInstructions: "Keybox sulla colonna in pietra accanto al cancello. La villa ha allarme perimetrale: disinserire con il codice fornito via WhatsApp.",
      localRecommendations: "Passeggiata serale in viale Ceccarini, spiaggia dog friendly al bagno 84, mercato ittico del porto il sabato mattina.",
      amenityDetails: "Sauna finlandese 4 posti, doccia emozionale, bbq Weber, ombrelloni e biciclette adulte incluse.",
      faqPairs: [
        { question: "La spa è riscaldata tutto l'anno?", answer: "Sì, la mini spa è disponibile tutto l'anno con temperatura impostata a 34°C." },
        { question: "Ci sono lettini per bambini?", answer: "Sono disponibili due lettini da campeggio su richiesta gratuita." },
      ],
      customContext: "Molti ospiti arrivano in gruppo per weekend lunghi: suggerire servizi chef a domicilio e transfer da Bologna/Rimini aeroporto.",
    },
    accommodationType: "casa_vacanze",
    municipalityTax: { municipality: "Riccione", rate: 2.8 },
  },
  {
    id: "camera-levante-bb",
    hostId: "user-marco-bianchi",
    name: "Camera Levante B&B Riccione",
    address: "Viale Ceccarini 112, Riccione",
    city: "Riccione",
    province: "RN",
    description: "Camera matrimoniale superior in B&B boutique con colazione artigianale, balconcino e accesso autonomo in pieno centro a Riccione.",
    status: "pulizia",
    nightlyRate: 96,
    weekendRate: 118,
    minNights: 1,
    cleaningFee: 24,
    smartPricing: "+14% nel weekend, +20% durante fiere wellness e concerti estivi",
    occupancyRate: 88,
    monthlyRevenue: 2980,
    cinCode: "IT099013B4C2H7N8K",
    cinStatus: "Registrato",
    istatStatus: "Inviato",
    photos: ["Camera superior con velluti blu", "Bagno con set cortesia premium", "Colazione artigianale", "Balcone su viale Ceccarini"],
    channels: [{ name: "Airbnb", active: true }, { name: "Booking.com", active: true }, { name: "Direct", active: true }],
    bookingSite: {
      slug: "camera-levante-bb",
      heroTitle: "Camera Levante B&B Riccione",
      heroSubtitle: "Una camera boutique nel cuore di Riccione",
      primaryColor: "#7c3aed",
      contactEmail: "stay@cameralevante.it",
      contactPhone: "+39 338 410 2211",
      seoTitle: "Camera Levante B&B Riccione | Boutique room in centro",
      seoDescription: "Camera superior con colazione inclusa, self check-in e balcone in pieno centro a Riccione.",
      galleryPhotos: ["Dettaglio welcome tray", "Vista sera sul centro", "Breakfast corner", "Doccia effetto pioggia"],
      amenities: ["Colazione inclusa", "Mini frigo", "Aria condizionata", "Self check-in", "Wi‑Fi", "Deposito bagagli"],
      houseRules: "Check-in dalle 14:30. Colazione 7:30-10:00. Vietato fumare. No animali. Max 2 ospiti.",
    },
    knowledgeBase: {
      houseRules: "La colazione è servita al piano terra, non usare stoviglie fuori dalla camera, mantenere volume basso nei corridoi dalle 22:00.",
      checkInInstructions: "Entrata laterale sul lato sinistro del palazzo. Il PIN attiva prima il portone e poi la serratura elettronica della camera 3.",
      localRecommendations: "Consigliato noleggio bici a 150 metri, aperitivo in Piazzale Roma e stabilimento convenzionato al bagno 92.",
      amenityDetails: "Materasso queen premium, macchina del caffè a capsule, smart TV 43'' e kit cortesia con prodotti naturali romagnoli.",
      faqPairs: [
        { question: "La colazione prevede opzioni gluten free?", answer: "Sì, avvisando in anticipo prepariamo una colazione dedicata." },
        { question: "Si può lasciare il bagaglio dopo il check-out?", answer: "Sì, fino alle 18:00 con deposito gratuito." },
      ],
      customContext: "Ospiti spesso in coppia per weekend brevi: proporre sempre pacchetto spiaggia e late check-out il sabato.",
    },
    accommodationType: "b_and_b",
    municipalityTax: { municipality: "Riccione", rate: 2.8 },
  },
  {
    id: "loft-san-mercuriale",
    hostId: "user-elena-rossi",
    name: "Loft San Mercuriale",
    address: "Via Giorgio Regnoli 33, Forlì",
    city: "Forlì",
    province: "FC",
    description: "Loft ristrutturato nel centro storico di Forlì, a pochi minuti da Piazza Saffi e dal campus universitario. Perfetto per city break e soggiorni business.",
    status: "occupato",
    nightlyRate: 108,
    weekendRate: 126,
    minNights: 2,
    cleaningFee: 38,
    smartPricing: "+10% nei weekend, +12% durante eventi in Fiera e periodi lauree campus",
    occupancyRate: 79,
    monthlyRevenue: 2730,
    cinCode: "IT040012C3D8J5L6P",
    cinStatus: "Registrato",
    istatStatus: "Da inviare",
    photos: ["Open space con travi a vista", "Cucina nera opaca", "Zona notte soppalcata", "Doccia walk-in"],
    channels: [{ name: "Airbnb", active: true }, { name: "Booking.com", active: true }, { name: "Direct", active: true }],
    bookingSite: {
      slug: "loft-san-mercuriale",
      heroTitle: "Loft San Mercuriale",
      heroSubtitle: "Design e comfort nel centro storico di Forlì",
      primaryColor: "#ea580c",
      contactEmail: "prenota@loftsanmercuriale.it",
      contactPhone: "+39 335 672 8841",
      seoTitle: "Loft San Mercuriale | Design apartment a Forlì",
      seoDescription: "Loft nel centro di Forlì con self check-in, zona lavoro e cucina attrezzata.",
      galleryPhotos: ["Soppalco con letto king", "Cucina full black", "Angolo lettura", "Ingresso con keypad"],
      amenities: ["Wi‑Fi 300 Mbps", "Self check-in", "Lavastoviglie", "Aria condizionata", "Zona studio", "Netflix"],
      houseRules: "Check-in dalle 15:00. Vietato fumare. No party. Animali di piccola taglia ammessi su richiesta. Raccolta differenziata obbligatoria.",
    },
    knowledgeBase: {
      houseRules: "Usare il parcheggio convenzionato di piazza Guido da Montefeltro, evitare rumori dalle 22:30, lasciare pulito il piano cottura a induzione.",
      checkInInstructions: "Il tastierino è nascosto nella nicchia in legno. Dopo l'apertura, ritirare il badge garage appeso al pannello in ingresso.",
      localRecommendations: "Mercato coperto di piazza Cavour, musei San Domenico, aperitivo in via delle Torri e gelato da La Nicchia.",
      amenityDetails: "Cucina a induzione, ferro da stiro, asciugatrice compatta e kit benvenuto con prodotti locali.",
      faqPairs: [
        { question: "Com'è il parcheggio?", answer: "È incluso un pass per il parcheggio coperto convenzionato a 5 minuti a piedi." },
        { question: "È disponibile il lettino bebé?", answer: "Sì, possiamo prepararlo senza costi extra con preavviso di 24 ore." },
      ],
      customContext: "Molti ospiti soggiornano per lavoro o visite ai musei: suggerire sempre parcheggio, orari centro e ristoranti raggiungibili a piedi.",
    },
    accommodationType: "appartamento",
    municipalityTax: { municipality: "Forlì", rate: 1.5 },
  },
  {
    id: "casa-melozzo-garden",
    hostId: "user-elena-rossi",
    name: "Casa Melozzo Garden",
    address: "Via Melozzo da Forlì 21, Forlì",
    city: "Forlì",
    province: "FC",
    description: "Casa vacanze con giardino privato, due camere e veranda coperta in zona tranquilla a 10 minuti dal centro di Forlì. Molto richiesta da famiglie.",
    status: "libero",
    nightlyRate: 148,
    weekendRate: 172,
    minNights: 2,
    cleaningFee: 60,
    smartPricing: "+14% weekend, +16% durante eventi sportivi e concerti estivi",
    occupancyRate: 74,
    monthlyRevenue: 3220,
    cinCode: "IT040012C9R2V4X7K",
    cinStatus: "Registrato",
    istatStatus: "Inviato",
    photos: ["Giardino con veranda", "Camera family", "Cucina country", "Soggiorno con libreria"],
    channels: [{ name: "Airbnb", active: true }, { name: "Booking.com", active: true }, { name: "Direct", active: true }],
    bookingSite: {
      slug: "casa-melozzo-garden",
      heroTitle: "Casa Melozzo Garden",
      heroSubtitle: "Una casa vacanze rilassante con giardino alle porte del centro",
      primaryColor: "#65a30d",
      contactEmail: "info@casamelozzogarden.it",
      contactPhone: "+39 335 672 8841",
      seoTitle: "Casa Melozzo Garden | Casa vacanze con giardino a Forlì",
      seoDescription: "Casa vacanze per famiglie a Forlì con giardino privato, due camere e parcheggio.",
      galleryPhotos: ["Colazione in veranda", "Giardino serale", "Camera doppia luminosa", "Ingresso privato"],
      amenities: ["Giardino privato", "Parcheggio gratuito", "Lavatrice", "Seggiolone", "Barbecue", "Self check-in"],
      houseRules: "Check-in dalle 15:30. No party. Vietato fumare all'interno. Animali ammessi solo nel giardino e previa approvazione.",
    },
    knowledgeBase: {
      houseRules: "Chiudere sempre il cancelletto del giardino, usare i teli dedicati per il barbecue, differenziare organico e plastica.",
      checkInInstructions: "La keybox è sul pilastro del cancelletto verde. Una volta entrati, il secondo telecomando del cancello è nel cassetto della console in soggiorno.",
      localRecommendations: "Parco urbano Franco Agosto, osteria in via Ravegnana, supermercato biologico a 6 minuti, pista ciclabile per il centro.",
      amenityDetails: "Barbecue Weber, veranda coperta, due camere matrimoniali e culla/lettino su richiesta.",
      faqPairs: [
        { question: "Il giardino è recintato?", answer: "Sì, completamente recintato e adatto anche a bambini piccoli." },
        { question: "È possibile fare check-in tardi?", answer: "Sì, il self check-in è disponibile fino a mezzanotte." },
      ],
      customContext: "Propietà scelta spesso da famiglie con auto: indicare sempre parcheggio, parchi e opzioni supermercato nelle vicinanze.",
    },
    accommodationType: "casa_vacanze",
    municipalityTax: { municipality: "Forlì", rate: 1.5 },
  },
];

const guests: GuestSeed[] = [
  { id: "guest-01", firstName: "Giulia", lastName: "Fabbri", email: "giulia.fabbri@example.it", phone: "+39 333 120 4401", documentType: "id_card", documentNumber: "CA998712", nationality: "IT", dateOfBirth: "1991-05-12", placeOfBirth: "Bologna" },
  { id: "guest-02", firstName: "Matteo", lastName: "Conti", email: "matteo.conti@example.it", phone: "+39 340 115 2299", documentType: "id_card", documentNumber: "AX663901", nationality: "IT", dateOfBirth: "1987-08-03", placeOfBirth: "Ravenna" },
  { id: "guest-03", firstName: "Laura", lastName: "Neri", email: "laura.neri@example.it", phone: "+39 347 662 1184", documentType: "id_card", documentNumber: "BZ540991", nationality: "IT", dateOfBirth: "1994-02-21", placeOfBirth: "Forlì" },
  { id: "guest-04", firstName: "Davide", lastName: "Moretti", email: "davide.moretti@example.it", phone: "+39 329 882 1011", documentType: "id_card", documentNumber: "CR150887", nationality: "IT", dateOfBirth: "1985-11-18", placeOfBirth: "Milano" },
  { id: "guest-05", firstName: "Anna", lastName: "Müller", email: "anna.mueller@example.de", phone: "+49 160 5542100", documentType: "passport", documentNumber: "C8X5512D", nationality: "DE", dateOfBirth: "1988-07-10", placeOfBirth: "München" },
  { id: "guest-06", firstName: "Thomas", lastName: "Weber", email: "thomas.weber@example.de", phone: "+49 171 6621004", documentType: "passport", documentNumber: "D5N2208Q", nationality: "DE", dateOfBirth: "1982-03-29", placeOfBirth: "Hamburg" },
  { id: "guest-07", firstName: "Julia", lastName: "Schneider", email: "julia.schneider@example.de", phone: "+49 172 8875410", documentType: "passport", documentNumber: "F1L6622R", nationality: "DE", dateOfBirth: "1990-09-14", placeOfBirth: "Köln" },
  { id: "guest-08", firstName: "Lukas", lastName: "Hoffmann", email: "lukas.hoffmann@example.de", phone: "+49 176 9912104", documentType: "passport", documentNumber: "H3K1147Z", nationality: "DE", dateOfBirth: "1993-01-07", placeOfBirth: "Berlin" },
  { id: "guest-09", firstName: "Sophie", lastName: "de Vries", email: "sophie.devries@example.nl", phone: "+31 6 18421003", documentType: "passport", documentNumber: "NL4432891", nationality: "NL", dateOfBirth: "1992-06-16", placeOfBirth: "Utrecht" },
  { id: "guest-10", firstName: "Pieter", lastName: "van Dijk", email: "pieter.vandijk@example.nl", phone: "+31 6 20774412", documentType: "passport", documentNumber: "NL1189205", nationality: "NL", dateOfBirth: "1986-04-09", placeOfBirth: "Rotterdam" },
  { id: "guest-11", firstName: "Emma", lastName: "Jansen", email: "emma.jansen@example.nl", phone: "+31 6 33551002", documentType: "passport", documentNumber: "NL9122041", nationality: "NL", dateOfBirth: "1995-12-12", placeOfBirth: "Eindhoven" },
  { id: "guest-12", firstName: "Koen", lastName: "Bakker", email: "koen.bakker@example.nl", phone: "+31 6 18770091", documentType: "passport", documentNumber: "NL6011742", nationality: "NL", dateOfBirth: "1984-02-01", placeOfBirth: "Groningen" },
  { id: "guest-13", firstName: "Charlotte", lastName: "Evans", email: "charlotte.evans@example.co.uk", phone: "+44 7700 900101", documentType: "passport", documentNumber: "UK822661", nationality: "GB", dateOfBirth: "1991-10-05", placeOfBirth: "Bristol" },
  { id: "guest-14", firstName: "Oliver", lastName: "Brown", email: "oliver.brown@example.co.uk", phone: "+44 7700 900202", documentType: "passport", documentNumber: "UK711542", nationality: "GB", dateOfBirth: "1983-05-19", placeOfBirth: "Leeds" },
  { id: "guest-15", firstName: "Emily", lastName: "Carter", email: "emily.carter@example.co.uk", phone: "+44 7700 900303", documentType: "passport", documentNumber: "UK901473", nationality: "GB", dateOfBirth: "1996-08-28", placeOfBirth: "London" },
  { id: "guest-16", firstName: "James", lastName: "Walker", email: "james.walker@example.co.uk", phone: "+44 7700 900404", documentType: "passport", documentNumber: "UK601154", nationality: "GB", dateOfBirth: "1988-01-30", placeOfBirth: "Manchester" },
  { id: "guest-17", firstName: "Martina", lastName: "Ricci", email: "martina.ricci@example.it", phone: "+39 338 871 0110", documentType: "id_card", documentNumber: "DX771102", nationality: "IT", dateOfBirth: "1990-04-20", placeOfBirth: "Cesena" },
  { id: "guest-18", firstName: "Elena", lastName: "Ferretti", email: "elena.ferretti@example.it", phone: "+39 342 610 4432", documentType: "id_card", documentNumber: "FD540031", nationality: "IT", dateOfBirth: "1989-09-09", placeOfBirth: "Firenze" },
  { id: "guest-19", firstName: "Hannah", lastName: "Schmidt", email: "hannah.schmidt@example.de", phone: "+49 177 6642012", documentType: "passport", documentNumber: "DE820021P", nationality: "DE", dateOfBirth: "1997-03-11", placeOfBirth: "Dresden" },
  { id: "guest-20", firstName: "Floor", lastName: "Smit", email: "floor.smit@example.nl", phone: "+31 6 22110999", documentType: "passport", documentNumber: "NL3001881", nationality: "NL", dateOfBirth: "1993-07-08", placeOfBirth: "Leiden" },
  { id: "guest-21", firstName: "George", lastName: "Collins", email: "george.collins@example.co.uk", phone: "+44 7700 900505", documentType: "passport", documentNumber: "UK400812", nationality: "GB", dateOfBirth: "1981-11-17", placeOfBirth: "Liverpool" },
  { id: "guest-22", firstName: "Lisa", lastName: "Becker", email: "lisa.becker@example.de", phone: "+49 151 28810071", documentType: "passport", documentNumber: "DE930771X", nationality: "DE", dateOfBirth: "1994-06-22", placeOfBirth: "Stuttgart" },
  { id: "guest-23", firstName: "Marco", lastName: "Vitale", email: "marco.vitale@example.it", phone: "+39 331 880 2201", documentType: "id_card", documentNumber: "GG220871", nationality: "IT", dateOfBirth: "1986-12-03", placeOfBirth: "Napoli" },
  { id: "guest-24", firstName: "Bram", lastName: "Visser", email: "bram.visser@example.nl", phone: "+31 6 22441008", documentType: "passport", documentNumber: "NL3305519", nationality: "NL", dateOfBirth: "1985-05-24", placeOfBirth: "Amsterdam" },
];

async function seed() {
  console.log("🌱 Seeding ospite-facile demo data...");

  await prisma.directBooking.deleteMany();
  await prisma.bookingSite.deleteMany();
  await prisma.guestDocument.deleteMany();
  await prisma.alloggiatiFilng.deleteMany();
  await prisma.communicationLog.deleteMany();
  await prisma.cleaningTask.deleteMany();
  await prisma.cleanerAssignment.deleteMany();
  await prisma.cleanerProfile.deleteMany();
  await prisma.pricingSuggestion.deleteMany();
  await prisma.pricingRule.deleteMany();
  await prisma.aiConversationConfig.deleteMany();
  await prisma.localEvent.deleteMany();
  await prisma.taxRemittanceReport.deleteMany();
  await prisma.tassaDiSoggiorno.deleteMany();
  await prisma.municipalityTaxRule.deleteMany();
  await prisma.communicationRule.deleteMany();
  await prisma.communicationTemplate.deleteMany();
  await prisma.channelConflict.deleteMany();
  await prisma.iCalEvent.deleteMany();
  await prisma.iCalFeed.deleteMany();
  await prisma.bookingLifecycleEvent.deleteMany();
  await prisma.bookingLifecycle.deleteMany();
  await prisma.revenueSnapshot.deleteMany();
  await prisma.propertyKnowledgeBase.deleteMany();
  await prisma.conciergeMessage.deleteMany();
  await prisma.conciergeConversation.deleteMany();
  await prisma.calendarBlock.deleteMany();
  await prisma.ownerInvoice.deleteMany();
  await prisma.ownerReport.deleteMany();
  await prisma.ownerProfile.deleteMany();
  await prisma.maintenanceTicket.deleteMany();
  await prisma.maintenanceVendor.deleteMany();
  await prisma.preventiveMaintenance.deleteMany();
  await prisma.guestReview.deleteMany();
  await prisma.reviewTemplate.deleteMany();
  await prisma.supplyLog.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.coHostRating.deleteMany();
  await prisma.coHostMatch.deleteMany();
  await prisma.coHostProfile.deleteMany();
  await prisma.istatReport.deleteMany();
  await prisma.istatBenchmark.deleteMany();
  await prisma.complianceDeadline.deleteMany();
  await prisma.jobExecution.deleteMany();
  await prisma.job.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.apiKeyRecord.deleteMany();
  await prisma.webhookDelivery.deleteMany();
  await prisma.webhookSubscription.deleteMany();
  await prisma.lockEvent.deleteMany();
  await prisma.accessCode.deleteMany();
  await prisma.guestPortalToken.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.complianceCheckItem.deleteMany();
  await prisma.safetyCheckItem.deleteMany();
  await prisma.compliance.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.property.deleteMany();
  await prisma.guest.deleteMany();
  await prisma.account.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();

  const today = utcDate(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
  const [managerPasswordHash, hostPasswordHash, cleanerOnePasswordHash, cleanerTwoPasswordHash] = await Promise.all([
    hashPassword("demo12345"),
    hashPassword("host12345"),
    hashPassword("marta12345"),
    hashPassword("luca12345"),
  ]);

  const manager = await prisma.user.create({
    data: {
      id: "user-manager-demo",
      email: "demo@ospitefacile.it",
      name: "Serena Guidi",
      passwordHash: managerPasswordHash,
      role: "manager",
      planTier: "professional",
      trialEndsAt: addDays(today, 45),
    },
  });

  await Promise.all(
    hosts.map((host) =>
      prisma.user.create({
        data: {
          id: host.id,
          email: host.email,
          name: host.name,
          passwordHash: hostPasswordHash,
          role: "owner",
          planTier: "host",
          trialEndsAt: addDays(today, 30),
        },
      }),
    ),
  );

  const cleanerUser1 = await prisma.user.create({
    data: { id: "user-cleaner-marta", email: "marta@ospitefacile.it", name: "Marta Casadei", passwordHash: cleanerOnePasswordHash, role: "cleaner", planTier: "starter" },
  });
  const cleanerUser2 = await prisma.user.create({
    data: { id: "user-cleaner-luca", email: "luca@ospitefacile.it", name: "Luca Monti", passwordHash: cleanerTwoPasswordHash, role: "cleaner", planTier: "starter" },
  });

  const propertyRecords = new Map<string, Awaited<ReturnType<typeof prisma.property.create>>>();
  for (const property of properties) {
    const created = await prisma.property.create({
      data: {
        id: property.id,
        userId: property.hostId,
        name: property.name,
        address: property.address,
        city: property.city,
        province: property.province,
        description: property.description,
        status: property.status,
        nightlyRate: property.nightlyRate,
        weekendRate: property.weekendRate,
        minNights: property.minNights,
        cleaningFee: property.cleaningFee,
        smartPricing: property.smartPricing,
        occupancyRate: property.occupancyRate,
        monthlyRevenue: property.monthlyRevenue,
        cinCode: property.cinCode,
        cinStatus: property.cinStatus,
        istatStatus: property.istatStatus,
        photos: JSON.stringify(property.photos),
        channels: JSON.stringify(property.channels),
      },
    });
    propertyRecords.set(property.id, created);
  }

  await prisma.bookingSite.createMany({
    data: properties.map((property) => ({
      userId: property.hostId,
      propertyId: property.id,
      slug: property.bookingSite.slug,
      template: property.city === "Forlì" ? "modern" : "classic",
      isPublished: true,
      heroTitle: property.bookingSite.heroTitle,
      heroSubtitle: property.bookingSite.heroSubtitle,
      primaryColor: property.bookingSite.primaryColor,
      contactEmail: property.bookingSite.contactEmail,
      contactPhone: property.bookingSite.contactPhone,
      seoTitle: property.bookingSite.seoTitle,
      seoDescription: property.bookingSite.seoDescription,
      galleryPhotos: JSON.stringify(property.bookingSite.galleryPhotos),
      amenities: JSON.stringify(property.bookingSite.amenities),
      houseRules: property.bookingSite.houseRules,
    })),
  });

  await prisma.propertyKnowledgeBase.createMany({
    data: properties.map((property) => ({
      propertyId: property.id,
      houseRules: property.knowledgeBase.houseRules,
      checkInInstructions: property.knowledgeBase.checkInInstructions,
      localRecommendations: property.knowledgeBase.localRecommendations,
      amenityDetails: property.knowledgeBase.amenityDetails,
      faqPairs: JSON.stringify(property.knowledgeBase.faqPairs),
      customContext: property.knowledgeBase.customContext,
    })),
  });

  await prisma.compliance.createMany({
    data: properties.map((property, index) => ({
      propertyId: property.id,
      cinCode: property.cinCode,
      cinStatus: property.cinStatus,
      tassaRiscossa: round(420 + index * 110),
      tassaDaVersare: round(78 + index * 16),
      tassaScadenza: toDateStr(addDays(today, 7 + index * 2)),
      istatStatus: property.istatStatus,
    })),
  });

  await prisma.safetyCheckItem.createMany({
    data: properties.flatMap((property) => [
      { propertyId: property.id, label: "Estintore presente", completed: true },
      { propertyId: property.id, label: "Rilevatore CO verificato", completed: property.city !== "Riccione" || property.id === "villa-darsena-riccione" },
      { propertyId: property.id, label: "Numeri emergenza esposti", completed: true },
      { propertyId: property.id, label: "Kit primo soccorso completo", completed: property.id !== "camera-levante-bb" },
    ]),
  });

  await prisma.complianceCheckItem.createMany({
    data: properties.flatMap((property) => [
      { propertyId: property.id, label: "CIN registrato", completed: true },
      { propertyId: property.id, label: "Alloggiati Web attivo", completed: true },
      { propertyId: property.id, label: "Registro tassa di soggiorno aggiornato", completed: property.city !== "Forlì" || property.id === "casa-melozzo-garden" },
      { propertyId: property.id, label: "Invio ISTAT mensile programmato", completed: property.istatStatus === "Inviato" },
    ]),
  });

  await prisma.complianceDeadline.createMany({
    data: properties.flatMap((property, index) => [
      { propertyId: property.id, type: "alloggiati", description: `Invio schedine Alloggiati per ${property.name}`, dueDate: toDateStr(addDays(today, 1 + index)), status: "pending" },
      { propertyId: property.id, type: "tassa_quarterly", description: `Versamento tassa di soggiorno ${property.city}`, dueDate: toDateStr(addDays(today, 12 + index)), status: index % 2 === 0 ? "pending" : "completed", completedAt: index % 2 === 0 ? undefined : addDays(today, -4) },
      { propertyId: property.id, type: "istat_monthly", description: `Chiusura report ISTAT ${property.city}`, dueDate: toDateStr(addDays(today, 5 + index)), status: property.istatStatus === "Inviato" ? "completed" : "pending", completedAt: property.istatStatus === "Inviato" ? addDays(today, -2) : undefined },
    ]),
  });

  const cleaner1 = await prisma.cleanerProfile.create({
    data: { userId: cleanerUser1.id, phone: "+39 347 555 0184", gpsEnabled: true, avgCleaningTime: 95, rating: 4.9, totalCleanings: 212 },
  });
  const cleaner2 = await prisma.cleanerProfile.create({
    data: { userId: cleanerUser2.id, phone: "+39 348 555 0241", gpsEnabled: true, avgCleaningTime: 125, rating: 4.7, totalCleanings: 176 },
  });

  await prisma.cleanerAssignment.createMany({
    data: [
      { cleanerId: cleaner2.id, propertyId: "suite-marina-rimini" },
      { cleanerId: cleaner2.id, propertyId: "villa-darsena-riccione" },
      { cleanerId: cleaner2.id, propertyId: "camera-levante-bb" },
      { cleanerId: cleaner1.id, propertyId: "loft-san-mercuriale" },
      { cleanerId: cleaner1.id, propertyId: "casa-melozzo-garden" },
    ],
  });

  await prisma.guest.createMany({ data: guests });

  const bookingOffsets = [-90, -78, -64, -50, -35, -19, -3, 11, 26, 42, 57];
  const bookingLengths = [3, 4, 5, 2, 6, 3, 4, 5, 3, 4, 4];
  const channels = ["Airbnb", "Booking.com", "Direct"];
  const bookings: Array<{
    id: string;
    propertyId: string;
    guestId: string;
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    startDate: string;
    endDate: string;
    channel: string;
    checkInTime: string;
    checkoutTime: string;
    checkInStatus: string;
    documents: string;
    totalAmount: number;
    guests: number;
    notes: string;
  }> = [];

  properties.forEach((property, propertyIndex) => {
    bookingOffsets.forEach((offset, bookingIndex) => {
      const guest = guests[(propertyIndex * bookingOffsets.length + bookingIndex) % guests.length];
      const startDate = addDays(today, offset + propertyIndex);
      const length = bookingLengths[bookingIndex] + (property.id === "villa-darsena-riccione" ? 1 : 0);
      const endDate = addDays(startDate, length);
      const guestsCount = property.id === "villa-darsena-riccione" ? 4 + (bookingIndex % 3) : property.id === "camera-levante-bb" ? 2 : 2 + (bookingIndex % 3);
      const channel = channels[(propertyIndex + bookingIndex) % channels.length];
      const rate = channel === "Direct" ? property.nightlyRate * 0.97 : channel === "Booking.com" ? property.weekendRate * 0.98 : property.weekendRate;
      const totalAmount = round(rate * length + property.cleaningFee + guestsCount * 4);
      const checkInStatus = startDate <= today && endDate > today
        ? property.city === "Forlì" ? "Self check-in inviato" : "Confermato"
        : startDate > today && startDate <= addDays(today, 3)
          ? "Confermato"
          : "In attesa documenti";
      const documents = startDate < today || startDate <= addDays(today, 5) ? "Ricevuti" : bookingIndex % 4 === 0 ? "Da verificare" : "Mancanti";
      bookings.push({
        id: `bk-${String(propertyIndex * bookingOffsets.length + bookingIndex + 1).padStart(3, "0")}`,
        propertyId: property.id,
        guestId: guest.id,
        guestName: `${guest.firstName} ${guest.lastName}`,
        guestEmail: guest.email,
        guestPhone: guest.phone,
        startDate: toDateStr(startDate),
        endDate: toDateStr(endDate),
        channel,
        checkInTime: property.id === "camera-levante-bb" ? "14:30" : property.city === "Forlì" ? "15:00" : "15:30",
        checkoutTime: property.id === "villa-darsena-riccione" ? "10:30" : "10:00",
        checkInStatus,
        documents,
        totalAmount,
        guests: guestsCount,
        notes: channel === "Direct" ? "Prenotazione diretta dal sito ufficiale" : bookingIndex % 2 === 0 ? "Richiesta check-in flessibile" : "Richiesta parcheggio o transfer",
      });
    });
  });

  const createdBookings = [] as Array<{ id: string; propertyId: string; guestId: string; startDate: string; endDate: string; channel: string; totalAmount: number; guests: number }>;
  for (const booking of bookings) {
    // guestId is not a Booking schema field — strip it before Prisma create
    const { guestId, ...bookingData } = booking;
    void guestId;
    const created = await prisma.booking.create({ data: bookingData });
    createdBookings.push({
      id: created.id,
      propertyId: booking.propertyId,
      guestId: booking.guestId,
      startDate: booking.startDate,
      endDate: booking.endDate,
      channel: booking.channel,
      totalAmount: booking.totalAmount,
      guests: booking.guests,
    });
  }

  const activePropertyIds = new Set(
    bookings.filter((booking) => booking.startDate <= toDateStr(today) && booking.endDate > toDateStr(today)).map((booking) => booking.propertyId),
  );
  for (const property of properties) {
    await prisma.property.update({
      where: { id: property.id },
      data: { status: activePropertyIds.has(property.id) ? "occupato" : property.status },
    });
  }

  const guestDocumentRows = createdBookings.flatMap((booking, index) => {
    const guest = guests.find((item) => item.id === booking.guestId)!;
    const status = booking.startDate <= toDateStr(today) || booking.startDate <= toDateStr(addDays(today, 5)) ? "verified" : index % 5 === 0 ? "pending" : "verified";
    const rows = [
      {
        bookingId: booking.id,
        guestId: guest.id,
        type: guest.documentType === "id_card" ? "id_card" : "passport",
        number: guest.documentNumber,
        issuedBy: guest.nationality === "IT" ? `Comune di ${guest.placeOfBirth}` : guest.nationality,
        expiryDate: guest.documentType === "id_card" ? "2030-12-31" : "2031-06-30",
        photoUrl: `https://cdn.ospitefacile.it/docs/${booking.id}/${guest.documentNumber}.jpg`,
        status,
        ocrData: JSON.stringify({ name: guest.firstName, surname: guest.lastName, nationality: guest.nationality, dob: guest.dateOfBirth, birthplace: guest.placeOfBirth }),
      },
    ];

    if (booking.guests > 3) {
      const companion = guests[(index + 7) % guests.length];
      rows.push({
        bookingId: booking.id,
        guestId: companion.id,
        type: companion.documentType === "id_card" ? "id_card" : "passport",
        number: companion.documentNumber,
        issuedBy: companion.nationality === "IT" ? `Comune di ${companion.placeOfBirth}` : companion.nationality,
        expiryDate: companion.documentType === "id_card" ? "2031-09-30" : "2032-05-31",
        photoUrl: `https://cdn.ospitefacile.it/docs/${booking.id}/${companion.documentNumber}.jpg`,
        status: status === "pending" ? "pending" : "verified",
        ocrData: JSON.stringify({ name: companion.firstName, surname: companion.lastName, nationality: companion.nationality, dob: companion.dateOfBirth, birthplace: companion.placeOfBirth }),
      });
    }

    return rows;
  });
  await prisma.guestDocument.createMany({ data: guestDocumentRows });

  await prisma.alloggiatiFilng.createMany({
    data: createdBookings.map((booking) => {
      const guest = guests.find((item) => item.id === booking.guestId)!;
      const start = Date.parse(`${booking.startDate}T00:00:00Z`);
      const filingStatus = start < today.getTime() ? "Inviato" : start <= addDays(today, 2).getTime() ? "Programmato" : "Da inviare";
      return {
        bookingId: booking.id,
        status: filingStatus,
        filedAt: filingStatus === "Inviato" ? addDays(new Date(start), -1) : undefined,
        receiptUrl: filingStatus === "Inviato" ? `AW-${booking.id.toUpperCase()}` : undefined,
        retryCount: filingStatus === "Da inviare" ? 0 : 1,
        guestData: JSON.stringify({ leadGuest: `${guest.firstName} ${guest.lastName}`, nationality: guest.nationality, document: guest.documentNumber, guests: booking.guests }),
      };
    }),
  });

  await prisma.tassaDiSoggiorno.createMany({
    data: createdBookings.map((booking) => {
      const property = properties.find((item) => item.id === booking.propertyId)!;
      const nights = nightsBetween(booking.startDate, booking.endDate);
      const collected = Date.parse(`${booking.startDate}T00:00:00Z`) <= today.getTime();
      const remitted = Date.parse(`${booking.endDate}T00:00:00Z`) < addDays(today, -20).getTime();
      return {
        bookingId: booking.id,
        municipality: property.municipalityTax.municipality,
        ratePerPerson: property.municipalityTax.rate,
        totalGuests: booking.guests,
        exemptGuests: booking.guests >= 4 && property.city === "Forlì" ? 1 : 0,
        nights,
        totalTax: round(property.municipalityTax.rate * nights * Math.max(1, booking.guests - (booking.guests >= 4 && property.city === "Forlì" ? 1 : 0))),
        status: remitted ? "Versata" : collected ? "Incassata" : "Da riscuotere",
        collectedAt: collected ? addDays(new Date(`${booking.startDate}T00:00:00Z`), -1) : undefined,
        remittedAt: remitted ? addDays(new Date(`${booking.endDate}T00:00:00Z`), 8) : undefined,
      };
    }),
  });

  for (const rule of DEFAULT_TAX_RULES) {
    await prisma.municipalityTaxRule.create({ data: rule });
  }
  for (const event of ROMAGNA_EVENTS) {
    await prisma.localEvent.create({ data: event });
  }

  const templateRecords = [] as Array<{ id: string; trigger: string }>;
  for (const tmpl of DEFAULT_TEMPLATES) {
    const record = await prisma.communicationTemplate.create({
      data: {
        name: `${tmpl.trigger}_${tmpl.language}`,
        trigger: tmpl.trigger,
        channel: tmpl.trigger === "check_in_day" ? "whatsapp" : "email",
        language: tmpl.language,
        subject: tmpl.subject,
        body: tmpl.body,
      },
    });
    templateRecords.push({ id: record.id, trigger: record.trigger });
  }

  await prisma.communicationRule.createMany({
    data: [
      ...templateRecords.filter((template) => ["booking_confirmed", "pre_arrival_48h", "review_request"].includes(template.trigger)).map((template, index) => ({ userId: "user-marco-bianchi", templateId: template.id, trigger: template.trigger, delayHours: index === 0 ? 0 : index === 1 ? -48 : 18 })),
      ...templateRecords.filter((template) => ["booking_confirmed", "check_in_day", "review_request"].includes(template.trigger)).map((template, index) => ({ userId: "user-elena-rossi", templateId: template.id, trigger: template.trigger, delayHours: index === 0 ? 0 : index === 1 ? -6 : 24 })),
    ],
  });

  await prisma.reviewTemplate.createMany({
    data: [
      { name: "positive_it", tone: "warm", category: "positive", language: "it", body: "Grazie {{guest_name}}! Siamo felici che il soggiorno sia andato bene. Ti aspettiamo presto di nuovo in Romagna." },
      { name: "positive_en", tone: "professional", category: "positive", language: "en", body: "Thank you {{guest_name}} for your lovely review. We would be delighted to host you again." },
      { name: "neutral_de", tone: "professional", category: "neutral", language: "de", body: "Vielen Dank für Ihr Feedback. Wir nutzen Ihre Hinweise bereits, um den Aufenthalt weiter zu verbessern." },
    ],
  });

  const bookingSiteRows = await prisma.bookingSite.findMany();
  const siteByPropertyId = new Map(bookingSiteRows.map((site) => [site.propertyId, site.id]));

  const directBookingRows = createdBookings
    .filter((booking) => booking.channel === "Direct" && Date.parse(`${booking.startDate}T00:00:00Z`) >= addDays(today, -10).getTime())
    .slice(0, 10)
    .map((booking, index) => ({
      bookingSiteId: siteByPropertyId.get(booking.propertyId)!,
      guestName: bookings.find((row) => row.id === booking.id)!.guestName,
      guestEmail: bookings.find((row) => row.id === booking.id)!.guestEmail,
      guestPhone: bookings.find((row) => row.id === booking.id)!.guestPhone,
      checkIn: booking.startDate,
      checkOut: booking.endDate,
      guests: booking.guests,
      totalAmount: booking.totalAmount,
      stripePaymentId: index % 2 === 0 ? `pi_${booking.id}` : undefined,
      status: Date.parse(`${booking.startDate}T00:00:00Z`) > today.getTime() ? "paid" : "confirmed",
    }));
  await prisma.directBooking.createMany({ data: directBookingRows });

  const feedRows = [] as Array<{ id: string; propertyId: string; channel: string; direction: string; feedUrl: string; lastSyncAt: Date; syncStatus: string }>;
  properties.forEach((property) => {
    feedRows.push(
      { id: `${property.id}-airbnb`, propertyId: property.id, channel: "Airbnb", direction: "import", feedUrl: `https://airbnb.com/calendar/ical/${property.id}.ics`, lastSyncAt: addDays(today, -1), syncStatus: "idle" },
      { id: `${property.id}-booking`, propertyId: property.id, channel: "Booking.com", direction: "import", feedUrl: `https://admin.booking.com/hotel/hoteladmin/ical/${property.id}`, lastSyncAt: addDays(today, -1), syncStatus: "idle" },
      { id: `${property.id}-direct`, propertyId: property.id, channel: "Direct", direction: "export", feedUrl: `https://book.${property.bookingSite.slug}.it/calendar.ics`, lastSyncAt: addDays(today, -1), syncStatus: "idle" },
    );
  });
  await prisma.iCalFeed.createMany({ data: feedRows });

  await prisma.iCalEvent.createMany({
    data: createdBookings.map((booking) => ({
      feedId: `${booking.propertyId}-${booking.channel === "Booking.com" ? "booking" : booking.channel === "Airbnb" ? "airbnb" : "direct"}`,
      uid: `${booking.id}@${booking.propertyId}`,
      summary: `${booking.channel} · ${bookings.find((row) => row.id === booking.id)!.guestName}`,
      dtStart: booking.startDate,
      dtEnd: booking.endDate,
      isBlock: false,
    })),
  });

  await prisma.channelConflict.createMany({
    data: [
      { propertyId: "suite-marina-rimini", dateStart: toDateStr(addDays(today, 24)), dateEnd: toDateStr(addDays(today, 26)), sourceA: "Airbnb", sourceB: "Direct", status: "resolved", resolvedAt: addDays(today, -2) },
      { propertyId: "loft-san-mercuriale", dateStart: toDateStr(addDays(today, 9)), dateEnd: toDateStr(addDays(today, 11)), sourceA: "Booking.com", sourceB: "Direct", status: "open" },
    ],
  });

  const communicationRows = createdBookings
    .filter((booking) => Date.parse(`${booking.startDate}T00:00:00Z`) >= addDays(today, -20).getTime())
    .slice(0, 26)
    .flatMap((booking, index) => {
      const guest = bookings.find((row) => row.id === booking.id)!;
      const baseSent = addDays(new Date(`${booking.startDate}T00:00:00Z`), -2);
      return [
        {
          bookingId: booking.id,
          channel: booking.channel === "Direct" ? "email" : "in_app",
          direction: "outgoing",
          subject: "Dettagli arrivo e check-in",
          body: `Ciao ${guest.guestName.split(" ")[0]}, trovi qui orario di arrivo, guida parcheggio e istruzioni di accesso per ${properties.find((p) => p.id === booking.propertyId)!.name}.`,
          status: "delivered",
          sentAt: baseSent,
          note: "Template pre-arrival con house manual e link documenti",
          timestamp: `${toDateStr(baseSent)} · 18:${String(index % 6).padStart(2, "0")}`,
        },
        {
          bookingId: booking.id,
          channel: booking.channel === "Direct" ? "whatsapp" : "in_app",
          direction: index % 4 === 0 ? "incoming" : "outgoing",
          subject: index % 4 === 0 ? "Richiesta parcheggio" : "Smart lock e supporto ospiti",
          body: index % 4 === 0
            ? "L'ospite chiede conferma del posto auto e dell'orario di accesso serale."
            : "Inviato PIN temporaneo smart lock, FAQ rapide e contatto assistenza locale.",
          status: "sent",
          sentAt: addDays(baseSent, 1),
          note: index % 4 === 0 ? "Messaggio ricevuto via chat OTA" : "Follow-up automatico check-in",
          timestamp: `${toDateStr(addDays(baseSent, 1))} · 09:${String((index * 3) % 6).padStart(2, "0")}`,
        },
      ];
    });
  await prisma.communicationLog.createMany({ data: communicationRows });

  const pricingRules = properties.flatMap((property) => [
    { propertyId: property.id, name: "Weekend", type: "weekend_uplift", adjustment: 12 + (property.city !== "Forlì" ? 4 : 0), isPercent: true, conditions: JSON.stringify({ daysOfWeek: [5, 6] }), priority: 1 },
    { propertyId: property.id, name: "Alta stagione", type: "seasonal", adjustment: property.city !== "Forlì" ? 22 : 14, isPercent: true, conditions: JSON.stringify({ dateRange: { start: "06-15", end: "09-10" } }), priority: 2 },
    { propertyId: property.id, name: "Min stay", type: "min_stay", adjustment: property.minNights, isPercent: false, conditions: JSON.stringify({ minNights: property.minNights }), priority: 3 },
    ...(property.city !== "Forlì"
      ? [{ propertyId: property.id, name: "Eventi Riviera", type: "event", adjustment: 18, isPercent: true, conditions: JSON.stringify({ eventSlugs: ["notte-rosa", "sigep", "meeting-rimini"] }), priority: 4 }]
      : []),
  ]);
  await prisma.pricingRule.createMany({ data: pricingRules });

  const cleanerByPropertyId = new Map<string, string>([
    ["suite-marina-rimini", cleaner2.id],
    ["villa-darsena-riccione", cleaner2.id],
    ["camera-levante-bb", cleaner2.id],
    ["loft-san-mercuriale", cleaner1.id],
    ["casa-melozzo-garden", cleaner1.id],
  ]);

  const cleaningRows = createdBookings
    .filter((booking) => Date.parse(`${booking.endDate}T00:00:00Z`) >= addDays(today, -15).getTime() && Date.parse(`${booking.endDate}T00:00:00Z`) <= addDays(today, 35).getTime())
    .slice(0, 18)
    .map((booking, index) => {
      const checkout = new Date(`${booking.endDate}T00:00:00Z`);
      const isPast = checkout < today;
      return {
        propertyId: booking.propertyId,
        cleanerId: cleanerByPropertyId.get(booking.propertyId)!,
        scheduledAt: addDays(checkout, 0),
        startedAt: isPast ? addDays(checkout, 0) : undefined,
        completedAt: isPast ? addDays(checkout, 0) : undefined,
        status: isPast ? "completed" : index % 3 === 0 ? "notified" : "pending",
        checkoutTime: properties.find((property) => property.id === booking.propertyId)!.bookingSite.slug === "villa-darsena-riccione" ? "10:30" : "10:00",
        checklist: JSON.stringify([
          { task: "Cambio biancheria", done: isPast },
          { task: "Riordino bagno", done: isPast },
          { task: booking.propertyId === "villa-darsena-riccione" ? "Controllo spa e giardino" : "Controllo smart lock", done: isPast },
        ]),
        photos: JSON.stringify(isPast ? [`https://cdn.ospitefacile.it/cleaning/${booking.id}/1.jpg`] : []),
        gpsArrival: isPast ? JSON.stringify({ lat: booking.propertyId.includes("forli") || booking.propertyId.includes("melozzo") ? 44.22 : 44.00, lng: booking.propertyId.includes("forli") || booking.propertyId.includes("melozzo") ? 12.04 : 12.65, timestamp: addDays(checkout, 0).toISOString() }) : undefined,
        notes: isPast ? "Pulizia completata e foto caricate" : "Preparare welcome kit e verifica accessi",
        duration: isPast ? (booking.propertyId === "villa-darsena-riccione" ? 150 : booking.propertyId === "camera-levante-bb" ? 70 : 95) : undefined,
      };
    });
  await prisma.cleaningTask.createMany({ data: cleaningRows });

  await prisma.subscription.createMany({
    data: [
      { userId: manager.id, planTier: "professional", status: "trialing", currentPeriodStart: today, currentPeriodEnd: addDays(today, 30), trialEnd: addDays(today, 45), propertyLimit: 50 },
      { userId: "user-marco-bianchi", planTier: "host", status: "active", currentPeriodStart: addDays(today, -15), currentPeriodEnd: addDays(today, 15), propertyLimit: 10 },
      { userId: "user-elena-rossi", planTier: "host", status: "active", currentPeriodStart: addDays(today, -20), currentPeriodEnd: addDays(today, 10), propertyLimit: 10 },
    ],
  });

  const subscriptions = await prisma.subscription.findMany();
  const subByUser = new Map(subscriptions.map((subscription) => [subscription.userId, subscription.id]));

  await prisma.invoice.createMany({
    data: [
      { subscriptionId: subByUser.get(manager.id)!, stripeInvoiceId: "in_demo_001", amount: 129, currency: "EUR", status: "paid", paidAt: addDays(today, -12), pdfUrl: "https://cdn.ospitefacile.it/billing/in_demo_001.pdf", hostedUrl: "https://billing.ospitefacile.it/in_demo_001" },
      { subscriptionId: subByUser.get("user-marco-bianchi")!, stripeInvoiceId: "in_marco_001", amount: 59, currency: "EUR", status: "paid", paidAt: addDays(today, -10), pdfUrl: "https://cdn.ospitefacile.it/billing/in_marco_001.pdf", hostedUrl: "https://billing.ospitefacile.it/in_marco_001" },
      { subscriptionId: subByUser.get("user-elena-rossi")!, stripeInvoiceId: "in_elena_001", amount: 59, currency: "EUR", status: "open", pdfUrl: "https://cdn.ospitefacile.it/billing/in_elena_001.pdf", hostedUrl: "https://billing.ospitefacile.it/in_elena_001" },
    ],
  });

  const periods = Array.from({ length: 5 }, (_, index) => startOfMonth(addMonths(today, -2 + index)));
  const taxRecords = await prisma.tassaDiSoggiorno.findMany();
  const taxByBookingId = new Map(taxRecords.map((record) => [record.bookingId, record]));
  const revenueRows = [] as Array<{
    propertyId: string;
    period: string;
    totalRevenue: number;
    otaCommissions: number;
    cleaningCosts: number;
    maintenanceCosts: number;
    supplyCosts: number;
    taxCollected: number;
    netRevenue: number;
    occupancyRate: number;
    adr: number;
    revpar: number;
    totalNights: number;
    bookedNights: number;
    bookingsByChannel: string;
  }>;

  for (const property of properties) {
    for (const period of periods) {
      const periodStart = toDateStr(period);
      const periodEnd = toDateStr(addDays(endOfMonth(period), 1));
      const periodBookings = createdBookings.filter((booking) => booking.propertyId === property.id && overlapNights(booking.startDate, booking.endDate, periodStart, periodEnd) > 0);
      const bookedNights = periodBookings.reduce((sum, booking) => sum + overlapNights(booking.startDate, booking.endDate, periodStart, periodEnd), 0);
      const totalRevenue = round(periodBookings.reduce((sum, booking) => {
        const overlap = overlapNights(booking.startDate, booking.endDate, periodStart, periodEnd);
        const totalNightsForBooking = nightsBetween(booking.startDate, booking.endDate);
        return sum + booking.totalAmount * (overlap / totalNightsForBooking);
      }, 0));
      const otaCommissions = round(periodBookings.reduce((sum, booking) => {
        const overlap = overlapNights(booking.startDate, booking.endDate, periodStart, periodEnd);
        const totalNightsForBooking = nightsBetween(booking.startDate, booking.endDate);
        const ratio = overlap / totalNightsForBooking;
        const pct = booking.channel === "Booking.com" ? 0.15 : booking.channel === "Airbnb" ? 0.03 : 0;
        return sum + booking.totalAmount * pct * ratio;
      }, 0));
      const cleaningCosts = round(periodBookings.filter((booking) => booking.endDate >= periodStart && booking.endDate < periodEnd).length * property.cleaningFee);
      const maintenanceCosts = round(periodBookings.length ? (property.id === "villa-darsena-riccione" ? 180 : property.id === "camera-levante-bb" ? 55 : 90) : 0);
      const supplyCosts = round(bookedNights * (property.id === "camera-levante-bb" ? 4.2 : 5.5));
      const taxCollected = round(periodBookings.reduce((sum, booking) => sum + (taxByBookingId.get(booking.id)?.totalTax ?? 0), 0));
      const totalNights = daysInMonth(period);
      const occupancyRate = round(totalNights ? (bookedNights / totalNights) * 100 : 0, 1);
      const adr = round(bookedNights ? totalRevenue / bookedNights : 0);
      const revpar = round(totalNights ? totalRevenue / totalNights : 0);
      const netRevenue = round(totalRevenue - otaCommissions - cleaningCosts - maintenanceCosts - supplyCosts);
      const bookingsByChannel = periodBookings.reduce<Record<string, number>>((acc, booking) => {
        acc[booking.channel] = (acc[booking.channel] ?? 0) + 1;
        return acc;
      }, {});
      revenueRows.push({ propertyId: property.id, period: monthKey(period), totalRevenue, otaCommissions, cleaningCosts, maintenanceCosts, supplyCosts, taxCollected, netRevenue, occupancyRate, adr, revpar, totalNights, bookedNights, bookingsByChannel: JSON.stringify(bookingsByChannel) });
    }
  }
  await prisma.revenueSnapshot.createMany({ data: revenueRows });

  await prisma.taxRemittanceReport.createMany({
    data: [
      { municipality: "Rimini", quarter: `${today.getUTCFullYear()}-Q2`, totalAmount: round(taxRecords.filter((record) => record.municipality === "Rimini").reduce((sum, record) => sum + record.totalTax, 0)), status: "submitted", submittedAt: addDays(today, -5), pdfUrl: "https://cdn.ospitefacile.it/tax/rimini-q2.pdf" },
      { municipality: "Riccione", quarter: `${today.getUTCFullYear()}-Q2`, totalAmount: round(taxRecords.filter((record) => record.municipality === "Riccione").reduce((sum, record) => sum + record.totalTax, 0)), status: "draft", pdfUrl: "https://cdn.ospitefacile.it/tax/riccione-q2.pdf" },
      { municipality: "Forlì", quarter: `${today.getUTCFullYear()}-Q2`, totalAmount: round(taxRecords.filter((record) => record.municipality === "Forlì").reduce((sum, record) => sum + record.totalTax, 0)), status: "confirmed", submittedAt: addDays(today, -8), pdfUrl: "https://cdn.ospitefacile.it/tax/forli-q2.pdf" },
    ],
  });

  await prisma.ownerProfile.createMany({
    data: hosts.map((host) => ({
      managerId: manager.id,
      ownerName: host.name,
      ownerEmail: host.email,
      ownerPhone: host.phone,
      partitaIva: host.partitaIva,
      codiceFiscale: host.codiceFiscale,
      address: host.address,
      commissionType: "percent",
      commissionValue: host.id === "user-marco-bianchi" ? 16 : 14,
      propertyIds: JSON.stringify(properties.filter((property) => property.hostId === host.id).map((property) => property.id)),
    })),
  });

  const ownerProfiles = await prisma.ownerProfile.findMany();
  const ownerProfileByName = new Map(ownerProfiles.map((profile) => [profile.ownerName, profile]));
  const lastTwoPeriods = periods.slice(-2).map((period) => monthKey(period));
  const ownerReportRows = [] as Array<{
    ownerProfileId: string;
    period: string;
    grossRevenue: number;
    otaCommissions: number;
    cleaningCosts: number;
    maintenanceCosts: number;
    supplyCosts: number;
    taxCollected: number;
    managerCommission: number;
    netOwnerPayout: number;
    status: string;
    pdfUrl: string;
    sentAt?: Date;
  }>;
  const ownerInvoiceRows = [] as Array<{
    ownerProfileId: string;
    invoiceNumber: string;
    period: string;
    amount: number;
    vatAmount: number;
    totalAmount: number;
    tipoDocumento: string;
    sdiStatus: string;
    xmlContent: string;
    pdfUrl: string;
    sentAt?: Date;
  }>;

  for (const host of hosts) {
    const ownerProfile = ownerProfileByName.get(host.name)!;
    const hostPropertyIds = properties.filter((property) => property.hostId === host.id).map((property) => property.id);
    for (const period of lastTwoPeriods) {
      const snapshots = revenueRows.filter((row) => row.period === period && hostPropertyIds.includes(row.propertyId));
      const grossRevenue = round(snapshots.reduce((sum, row) => sum + row.totalRevenue, 0));
      const otaCommissions = round(snapshots.reduce((sum, row) => sum + row.otaCommissions, 0));
      const cleaningCosts = round(snapshots.reduce((sum, row) => sum + row.cleaningCosts, 0));
      const maintenanceCosts = round(snapshots.reduce((sum, row) => sum + row.maintenanceCosts, 0));
      const supplyCosts = round(snapshots.reduce((sum, row) => sum + row.supplyCosts, 0));
      const taxCollected = round(snapshots.reduce((sum, row) => sum + row.taxCollected, 0));
      const managerCommission = round(grossRevenue * (ownerProfile.commissionValue / 100));
      const netOwnerPayout = round(grossRevenue - otaCommissions - cleaningCosts - maintenanceCosts - supplyCosts - managerCommission);
      ownerReportRows.push({ ownerProfileId: ownerProfile.id, period, grossRevenue, otaCommissions, cleaningCosts, maintenanceCosts, supplyCosts, taxCollected, managerCommission, netOwnerPayout, status: period === lastTwoPeriods[lastTwoPeriods.length - 1] ? "generated" : "sent", pdfUrl: `https://cdn.ospitefacile.it/owners/${ownerProfile.id}/${period}.pdf`, sentAt: period === lastTwoPeriods[lastTwoPeriods.length - 1] ? undefined : addDays(today, -7) });
      ownerInvoiceRows.push({ ownerProfileId: ownerProfile.id, invoiceNumber: `OF-${period.replace("-", "")}-${ownerProfile.id.slice(-4)}`, period, amount: managerCommission, vatAmount: round(managerCommission * 0.22), totalAmount: round(managerCommission * 1.22), tipoDocumento: "TD01", sdiStatus: period === lastTwoPeriods[lastTwoPeriods.length - 1] ? "generated" : "delivered", xmlContent: `<Fattura><Periodo>${period}</Periodo><Importo>${managerCommission}</Importo></Fattura>`, pdfUrl: `https://cdn.ospitefacile.it/owners/${ownerProfile.id}/invoice-${period}.pdf`, sentAt: period === lastTwoPeriods[lastTwoPeriods.length - 1] ? undefined : addDays(today, -6) });
    }
  }
  await prisma.ownerReport.createMany({ data: ownerReportRows });
  await prisma.ownerInvoice.createMany({ data: ownerInvoiceRows });

  await prisma.maintenanceVendor.createMany({
    data: [
      { id: "vendor-acqua", name: "IdroRomagna Service", specialty: "plumbing", phone: "+39 0541 778811", email: "interventi@idroromagna.it", rating: 4.8, totalJobs: 44, notes: "Copertura Riviera in 24h" },
      { id: "vendor-elettrico", name: "Volt House SRL", specialty: "electrical", phone: "+39 0543 220199", email: "help@volthouse.it", rating: 4.7, totalJobs: 37, notes: "Disponibile per serrature smart e domotica" },
      { id: "vendor-giardino", name: "Green Home Care", specialty: "general", phone: "+39 0541 661901", email: "info@greenhomecare.it", rating: 4.9, totalJobs: 29, notes: "Giardini e outdoor per ville" },
    ],
  });

  await prisma.maintenanceTicket.createMany({
    data: [
      { propertyId: "suite-marina-rimini", reporterId: cleaner2.id, category: "appliance", urgency: "normal", title: "Sostituzione telecomando climatizzatore", description: "Il telecomando del dual split non risponde correttamente.", photos: JSON.stringify(["https://cdn.ospitefacile.it/maintenance/suite-marina-rimini/remote.jpg"]), status: "resolved", vendorId: "vendor-elettrico", estimatedCost: 55, actualCost: 49, resolvedAt: addDays(today, -12), scheduledFor: addDays(today, -13), notes: "Sostituito con modello compatibile originale." },
      { propertyId: "villa-darsena-riccione", reporterId: cleaner2.id, category: "plumbing", urgency: "high", title: "Pressione bassa doccia spa", description: "Calo di pressione nella doccia emozionale della spa privata.", photos: JSON.stringify(["https://cdn.ospitefacile.it/maintenance/villa-darsena-riccione/spa.jpg"]), status: "in_progress", vendorId: "vendor-acqua", estimatedCost: 220, scheduledFor: addDays(today, 2), notes: "Ricambio in arrivo, confermare accesso tecnico con prossimo guest." },
      { propertyId: "camera-levante-bb", reporterId: cleaner2.id, category: "general", urgency: "normal", title: "Tenda oscurante da registrare", description: "La tenda blackout si chiude con attrito lato balcone.", status: "assigned", vendorId: "vendor-giardino", estimatedCost: 70, scheduledFor: addDays(today, 5), notes: "Intervento rapido tra due soggiorni." },
      { propertyId: "loft-san-mercuriale", reporterId: cleaner1.id, category: "electrical", urgency: "high", title: "Batteria tastierino smart lock al 18%", description: "Notifica batteria bassa ricevuta dal lock provider.", status: "resolved", vendorId: "vendor-elettrico", estimatedCost: 30, actualCost: 22, resolvedAt: addDays(today, -3), scheduledFor: addDays(today, -4), notes: "Sostituite batterie e testato accesso." },
      { propertyId: "casa-melozzo-garden", reporterId: cleaner1.id, category: "structural", urgency: "normal", title: "Verifica chiusura cancelletto giardino", description: "Il cancelletto esterno non aggancia sempre al primo colpo.", status: "open", estimatedCost: 95, scheduledFor: addDays(today, 8), notes: "Monitorare prossimi check-in familiari." },
      { propertyId: "casa-melozzo-garden", reporterId: manager.id, category: "general", urgency: "low", title: "Riverniciatura panca veranda", description: "Panca esterna da ripristinare prima dell'estate.", status: "open", vendorId: "vendor-giardino", estimatedCost: 110, notes: "Può essere pianificata in bassa stagione." },
    ],
  });

  await prisma.preventiveMaintenance.createMany({
    data: properties.flatMap((property) => [
      { propertyId: property.id, taskName: "Controllo rilevatori e batterie", category: "electrical", intervalDays: 90, lastCompletedAt: addDays(today, -30), nextDueAt: addDays(today, 60), notes: "Verifica dispositivi sicurezza e smart lock." },
      { propertyId: property.id, taskName: "Deep clean stagionale", category: "general", intervalDays: 120, lastCompletedAt: addDays(today, -45), nextDueAt: addDays(today, 75), notes: "Tessili, materassi e infissi." },
    ]),
  });

  const pastBookings = createdBookings.filter((booking) => Date.parse(`${booking.endDate}T00:00:00Z`) < today.getTime());
  await prisma.guestReview.createMany({
    data: pastBookings.slice(0, 18).map((booking, index) => ({
      propertyId: booking.propertyId,
      bookingId: booking.id,
      guestName: bookings.find((row) => row.id === booking.id)!.guestName,
      platform: booking.channel === "Booking.com" ? "booking_com" : booking.channel === "Airbnb" ? "airbnb" : "direct",
      rating: index % 7 === 0 ? 4.4 : index % 5 === 0 ? 4.7 : 5,
      reviewText: index % 7 === 0
        ? "Ottima posizione e check-in fluido. Solo il materasso era un po' più rigido del previsto."
        : booking.propertyId === "villa-darsena-riccione"
          ? "Villa splendida, giardino curatissimo e spa super apprezzata dal gruppo."
          : booking.propertyId === "camera-levante-bb"
            ? "Camera curata, colazione ottima e centro comodissimo."
            : "Casa molto pulita, istruzioni chiare e host rapidissima nelle risposte.",
      sentiment: index % 7 === 0 ? "neutral" : "positive",
      responseText: index % 7 === 0 ? "Grazie per il feedback sul materasso, stiamo già valutando un topper aggiuntivo." : "Grazie per aver scelto la nostra struttura, speriamo di rivedervi presto in Romagna!",
      respondedAt: addDays(new Date(`${booking.endDate}T00:00:00Z`), 3),
      requestedAt: addDays(new Date(`${booking.endDate}T00:00:00Z`), 1),
      receivedAt: addDays(new Date(`${booking.endDate}T00:00:00Z`), 2),
      isVerified: true,
    })),
  });

  const accessCodeRows = createdBookings
    .filter((booking) => Date.parse(`${booking.endDate}T00:00:00Z`) >= addDays(today, -7).getTime())
    .slice(0, 20)
    .map((booking, index) => ({
      id: `code-${booking.id}`,
      propertyId: booking.propertyId,
      bookingId: booking.id,
      code: `${3000 + index}${(index % 9) + 1}`,
      codeType: "pin",
      lockProvider: booking.propertyId === "villa-darsena-riccione" ? "ttlock" : "nuki",
      status: Date.parse(`${booking.endDate}T00:00:00Z`) < today.getTime() ? "expired" : "active",
      startAt: addDays(new Date(`${booking.startDate}T00:00:00Z`), -1),
      endAt: addDays(new Date(`${booking.endDate}T00:00:00Z`), 0),
      usedAt: Date.parse(`${booking.startDate}T00:00:00Z`) < today.getTime() ? new Date(`${booking.startDate}T16:10:00Z`) : undefined,
    }));
  await prisma.accessCode.createMany({ data: accessCodeRows });

  await prisma.lockEvent.createMany({
    data: accessCodeRows.flatMap((code) => [
      { accessCodeId: code.id, eventType: "code_created", details: JSON.stringify({ provider: code.lockProvider, propertyId: code.propertyId }), timestamp: addDays(code.startAt, -1) },
      ...(code.usedAt ? [{ accessCodeId: code.id, eventType: "unlock", details: JSON.stringify({ source: "guest_pin", propertyId: code.propertyId }), timestamp: code.usedAt }] : []),
      ...(code.status === "expired" ? [{ accessCodeId: code.id, eventType: "code_expired", details: JSON.stringify({ bookingId: code.bookingId }), timestamp: code.endAt }] : []),
    ]),
  });

  await prisma.conciergeConversation.createMany({
    data: createdBookings
      .filter((booking) => Date.parse(`${booking.startDate}T00:00:00Z`) >= addDays(today, -2).getTime() && Date.parse(`${booking.startDate}T00:00:00Z`) <= addDays(today, 20).getTime())
      .slice(0, 8)
      .map((booking) => ({ bookingId: booking.id, guestEmail: bookings.find((row) => row.id === booking.id)!.guestEmail, channel: booking.channel === "Direct" ? "whatsapp" : "email", status: Date.parse(`${booking.endDate}T00:00:00Z`) > today.getTime() ? "active" : "resolved" })),
  });

  const conversations = await prisma.conciergeConversation.findMany();
  await prisma.conciergeMessage.createMany({
    data: conversations.flatMap((conversation, index) => [
      { conversationId: conversation.id, role: "assistant", content: "Benvenuto! Qui trovi il manuale digitale della casa, le istruzioni di accesso e i consigli locali.", createdAt: addDays(today, -(index % 3)) },
      { conversationId: conversation.id, role: "guest", content: index % 2 === 0 ? "Possiamo arrivare un po' prima?" : "Avete consigli per parcheggio o ristoranti vicini?", createdAt: addDays(today, -(index % 2)) },
      { conversationId: conversation.id, role: "assistant", content: index % 2 === 0 ? "Se l'appartamento sarà pronto vi avvisiamo entro le 13:00 con accesso anticipato." : "Sì, vi invio subito una mini guida con parcheggi, spiagge e ristoranti consigliati.", createdAt: addDays(today, 0) },
    ]),
  });

  await prisma.istatReport.createMany({
    data: properties.map((property) => {
      const propertyBookings = createdBookings.filter((booking) => booking.propertyId === property.id && booking.startDate.startsWith(monthKey(today)));
      const italianGuests = propertyBookings.filter((booking) => guests.find((guest) => guest.id === booking.guestId)?.nationality === "IT").length;
      const foreignGuests = propertyBookings.length - italianGuests;
      const totalNights = propertyBookings.reduce((sum, booking) => sum + nightsBetween(booking.startDate, booking.endDate), 0);
      return {
        propertyId: property.id,
        period: monthKey(today),
        totalArrivals: propertyBookings.length,
        totalDepartures: propertyBookings.length,
        totalNights,
        italianGuests,
        foreignGuests,
        nationalityBreakdown: JSON.stringify(propertyBookings.reduce<Record<string, number>>((acc, booking) => {
          const nationality = guests.find((guest) => guest.id === booking.guestId)?.nationality ?? "IT";
          acc[nationality] = (acc[nationality] ?? 0) + 1;
          return acc;
        }, {})),
        accommodationType: property.accommodationType,
        formC59Data: JSON.stringify({ city: property.city, rooms: property.accommodationType === "b_and_b" ? 1 : property.id === "villa-darsena-riccione" ? 4 : 2 }),
        status: property.istatStatus === "Inviato" ? "submitted" : "draft",
        submittedAt: property.istatStatus === "Inviato" ? addDays(today, -2) : undefined,
        pdfUrl: `https://cdn.ospitefacile.it/istat/${property.id}-${monthKey(today)}.pdf`,
      };
    }),
  });

  await prisma.istatBenchmark.createMany({
    data: [
      { province: "FC", period: monthKey(today), avgOccupancyRate: 71.4, avgStayDuration: 2.8, totalArrivals: 2140, internationalPercent: 38.6, topNationalities: JSON.stringify(["IT", "DE", "NL", "GB"]) },
      { province: "RN", period: monthKey(today), avgOccupancyRate: 79.8, avgStayDuration: 4.1, totalArrivals: 5880, internationalPercent: 54.2, topNationalities: JSON.stringify(["DE", "NL", "IT", "GB"]) },
    ],
  });

  await prisma.notification.createMany({
    data: [
      { userId: manager.id, type: "action", title: "2 ticket manutenzione aperti", body: "Rimane da pianificare l'intervento spa a Riccione e il cancelletto a Forlì.", priority: "high", actionUrl: "/maintenance", metadata: JSON.stringify({ openTickets: 2 }) },
      { userId: "user-marco-bianchi", type: "info", title: "Nuove prenotazioni dirette confermate", body: "Tre soggiorni futuri sono passati a stato paid via sito diretto.", priority: "normal", actionUrl: "/bookings", metadata: JSON.stringify({ channel: "Direct", count: 3 }) },
      { userId: "user-marco-bianchi", type: "warning", title: "Tassa di soggiorno Riccione da versare", body: "Report del trimestre in bozza: verifica importi e allegato PDF.", priority: "high", actionUrl: "/compliance/tax", metadata: JSON.stringify({ municipality: "Riccione" }) },
      { userId: "user-elena-rossi", type: "success", title: "Smart lock Loft San Mercuriale verificato", body: "Batterie sostituite e accessi testati con successo.", priority: "normal", readAt: addDays(today, -2), actionUrl: "/access-codes", metadata: JSON.stringify({ propertyId: "loft-san-mercuriale" }) },
      { userId: "user-elena-rossi", type: "info", title: "Report proprietario disponibile", body: "È pronto il report mensile con payout netto e commissioni di gestione.", priority: "normal", actionUrl: "/owners/reports", metadata: JSON.stringify({ period: lastTwoPeriods[lastTwoPeriods.length - 1] }) },
    ],
  });

  // ─── BookingLifecycle + BookingLifecycleEvent ───
  const lifecycleRows = createdBookings.map((booking) => {
    const now = today.getTime();
    const start = Date.parse(`${booking.startDate}T00:00:00Z`);
    const end = Date.parse(`${booking.endDate}T00:00:00Z`);
    const state =
      end < now ? "review_requested" :
      start < now && end > now ? "checked_in" :
      start <= addDays(today, 2).getTime() ? "alloggiati_filed" :
      "documents_pending";
    return {
      bookingId: booking.id,
      state,
      automationMode: "suggest",
      lastTransitionAt: addDays(today, start < now ? -1 : 0),
    };
  });
  await prisma.bookingLifecycle.createMany({ data: lifecycleRows });

  const lifecycles = await prisma.bookingLifecycle.findMany();
  const lifecycleByBookingId = new Map(lifecycles.map((lc) => [lc.bookingId, lc.id]));
  await prisma.bookingLifecycleEvent.createMany({
    data: createdBookings.flatMap((booking) => {
      const lcId = lifecycleByBookingId.get(booking.id)!;
      const start = Date.parse(`${booking.startDate}T00:00:00Z`);
      const past = start < today.getTime();
      const events = [
        { lifecycleId: lcId, fromState: "created", toState: "documents_pending", trigger: "auto", featureAction: "alloggiati.requestDocuments", status: "success", executedAt: addDays(new Date(`${booking.startDate}T00:00:00Z`), -7) },
      ];
      if (past) {
        events.push({ lifecycleId: lcId, fromState: "documents_pending", toState: "alloggiati_filed", trigger: "auto", featureAction: "alloggiati.submit", status: "success", executedAt: addDays(new Date(`${booking.startDate}T00:00:00Z`), -1) });
        events.push({ lifecycleId: lcId, fromState: "alloggiati_filed", toState: "checked_in", trigger: "auto", featureAction: "communication.sendCheckIn", status: "success", executedAt: new Date(`${booking.startDate}T15:30:00Z`) });
      }
      return events;
    }),
  });

  // ─── InventoryItem + SupplyLog ───
  const inventoryRows = properties.flatMap((property) => [
    { propertyId: property.id, name: "Lenzuola queen", category: "linens", unit: "set", currentLevel: "ok", reorderThreshold: 3, costPerUnit: 28, preferredSupplier: "BiancheriaRomagna.it" },
    { propertyId: property.id, name: "Asciugamani set (4 pz)", category: "linens", unit: "set", currentLevel: "ok", reorderThreshold: 4, costPerUnit: 18, preferredSupplier: "BiancheriaRomagna.it" },
    { propertyId: property.id, name: "Shampoo 30ml", category: "toiletries", unit: "pz", currentLevel: property.id === "camera-levante-bb" ? "low" : "ok", reorderThreshold: 20, costPerUnit: 1.1, preferredSupplier: "HotelSupply.it" },
    { propertyId: property.id, name: "Sapone corpo 30ml", category: "toiletries", unit: "pz", currentLevel: "ok", reorderThreshold: 20, costPerUnit: 0.9, preferredSupplier: "HotelSupply.it" },
    { propertyId: property.id, name: "Detergente pavimenti", category: "cleaning", unit: "L", currentLevel: "ok", reorderThreshold: 2, costPerUnit: 6.5, preferredSupplier: "Pulizie Pro" },
    { propertyId: property.id, name: "Capsule caffè", category: "kitchen", unit: "pz", currentLevel: property.id === "suite-marina-rimini" ? "low" : "ok", reorderThreshold: 10, costPerUnit: 0.45, preferredSupplier: "NespressoB2B" },
    ...(property.id === "villa-darsena-riccione" || property.id === "casa-melozzo-garden"
      ? [{ propertyId: property.id, name: "Sacchi spazzatura", category: "cleaning", unit: "pz", currentLevel: "ok", reorderThreshold: 30, costPerUnit: 0.15, preferredSupplier: "Pulizie Pro" }]
      : []),
  ]);
  await prisma.inventoryItem.createMany({ data: inventoryRows });

  const inventoryItems = await prisma.inventoryItem.findMany();
  await prisma.supplyLog.createMany({
    data: inventoryItems.flatMap((item, index) => [
      { inventoryItemId: item.id, action: "restock", quantity: 10, cost: round(item.costPerUnit * 10), reportedBy: "Marta Casadei", notes: "Rifornimento mensile", createdAt: addDays(today, -14 - (index % 7)) },
      ...(item.currentLevel === "low"
        ? [{ inventoryItemId: item.id, action: "flagged_low", quantity: 0, cost: 0, reportedBy: "Sistema automatico", notes: "Livello sotto soglia di riordino", createdAt: addDays(today, -1) }]
        : [{ inventoryItemId: item.id, action: "consumed", quantity: 4 + (index % 3), cost: 0, reportedBy: index % 2 === 0 ? "Marta Casadei" : "Luca Monti", notes: "", createdAt: addDays(today, -3) }]),
    ]),
  });

  // ─── GuestPortalToken ───
  const portalTokenRows = createdBookings
    .filter((booking) => Date.parse(`${booking.startDate}T00:00:00Z`) >= addDays(today, -5).getTime())
    .slice(0, 16)
    .map((booking, index) => ({
      bookingId: booking.id,
      token: `gpt-${booking.id}-${String(index).padStart(3, "0")}`,
      expiresAt: addDays(new Date(`${booking.endDate}T00:00:00Z`), 1),
      accessedAt: Date.parse(`${booking.startDate}T00:00:00Z`) < today.getTime() ? new Date(`${booking.startDate}T14:45:00Z`) : undefined,
      metadata: JSON.stringify({ propertyId: booking.propertyId, channel: booking.channel }),
    }));
  await prisma.guestPortalToken.createMany({ data: portalTokenRows });

  // ─── PricingSuggestion ───
  const pricingSuggestionRows = properties.flatMap((property) =>
    Array.from({ length: 14 }, (_, dayOffset) => {
      const date = toDateStr(addDays(today, dayOffset + 1));
      const isWeekend = new Date(`${date}T00:00:00Z`).getUTCDay() >= 5;
      const isHighSeason = date >= `${today.getUTCFullYear()}-06-15` && date <= `${today.getUTCFullYear()}-09-10`;
      const suggestedRate = round(property.nightlyRate * (1 + (isHighSeason ? 0.22 : 0) + (isWeekend ? 0.12 : 0)));
      return {
        propertyId: property.id,
        date,
        currentRate: property.nightlyRate,
        suggestedRate,
        reason: isHighSeason && isWeekend ? "Alta stagione + weekend" : isHighSeason ? "Alta stagione" : isWeekend ? "Weekend" : "Tariffa base ottimizzata",
        confidence: isHighSeason ? 0.91 : isWeekend ? 0.87 : 0.78,
        status: dayOffset < 3 ? "applied" : "pending",
      };
    })
  );
  await prisma.pricingSuggestion.createMany({ data: pricingSuggestionRows });

  // ─── AiConversationConfig ───
  await prisma.aiConversationConfig.createMany({
    data: properties.map((property) => ({
      propertyId: property.id,
      tone: property.accommodationType === "b_and_b" ? "friendly" : "professional",
      autoReply: property.hostId === "user-elena-rossi",
      confidenceThreshold: 0.85,
      languages: JSON.stringify(["it", "en", "de"]),
      maxAutoRepliesPerDay: 50,
      systemPrompt: `Sei il concierge digitale di ${property.name}. Rispondi in modo ${property.accommodationType === "b_and_b" ? "caldo e accogliente" : "professionale e puntuale"}. Usa sempre le informazioni della knowledge base della struttura.`,
    })),
  });

  // ─── CoHostProfile + CoHostMatch ───
  const coHostUser = await prisma.user.create({
    data: { id: "user-cohost-serena", email: "serena.guidi@cohost.it", name: "Serena Guidi", passwordHash: managerPasswordHash, role: "manager", planTier: "professional" },
  });
  const coHostProfile = await prisma.coHostProfile.create({
    data: {
      userId: coHostUser.id,
      displayName: "Serena Guidi – Gestione Completa",
      bio: "Property manager con 6 anni di esperienza sulla Riviera romagnola e Forlì. Specializzata in compliance, comunicazione ospiti e revenue management.",
      phone: "+39 346 980 2211",
      coverageArea: "Rimini, Riccione, Forlì-Cesena",
      servicePackages: JSON.stringify(["full_management", "check_in_only", "compliance_only"]),
      portfolioSize: 14,
      yearsExperience: 6,
      rating: 4.9,
      totalMatches: 8,
      isVerified: true,
    },
  });
  await prisma.coHostMatch.create({
    data: {
      ownerUserId: "user-marco-bianchi",
      coHostProfileId: coHostProfile.id,
      propertyIds: JSON.stringify(["suite-marina-rimini", "villa-darsena-riccione", "camera-levante-bb"]),
      serviceType: "full_management",
      commissionType: "percent",
      commissionValue: 16,
      status: "active",
      startDate: toDateStr(addDays(today, -90)),
      platformFeePercent: 7.5,
      notes: "Gestione completa tre strutture Rimini/Riccione.",
    },
  });

  console.log("✅ ospite-facile seed completed successfully!");
  console.log(`   - 1 demo manager, 2 hosts, 2 cleaners, 1 co-host profile`);
  console.log(`   - ${properties.length} properties in Rimini, Riccione and Forlì`);
  console.log(`   - ${createdBookings.length} bookings across the last 3 months and next 2 months`);
  console.log(`   - ${guests.length} guests, ${guestDocumentRows.length} guest documents, ${cleaningRows.length} cleaning tasks`);
  console.log(`   - ${revenueRows.length} revenue snapshots, ${accessCodeRows.length} access codes, ${ownerReportRows.length} owner reports`);
  console.log(`   - BookingLifecycles, InventoryItems/SupplyLogs, GuestPortalTokens, PricingSuggestions, AiConversationConfig, CoHostProfile seeded`);
}

seed()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
