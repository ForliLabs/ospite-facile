import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { hashPassword } from "../src/lib/security";
import { DEFAULT_TAX_RULES } from "../src/lib/tax-calculator";
import { ROMAGNA_EVENTS } from "../src/lib/pricing-engine";
import { DEFAULT_TEMPLATES } from "../src/lib/communication";

const adapter = new PrismaBetterSqlite3({ url: "file:dev.db" });
const prisma = new PrismaClient({ adapter });

/** Format a Date as YYYY-MM-DD for booking date fields. */
function toDateStr(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Return a new Date offset by `days` from `base`. */
function addDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

/** Human-readable short timestamp relative to today, e.g. "12 mag · 18:20". */
function relativeTimestamp(daysOffset: number, time: string): string {
  const d = addDays(new Date(), daysOffset);
  const day = d.getDate();
  const months = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
  return `${day} ${months[d.getMonth()]} · ${time}`;
}

async function seed() {
  console.log("🌱 Seeding database...");

  // Clean existing data
  await prisma.directBooking.deleteMany();
  await prisma.bookingSite.deleteMany();
  await prisma.cleaningTask.deleteMany();
  await prisma.cleanerAssignment.deleteMany();
  await prisma.cleanerProfile.deleteMany();
  await prisma.pricingSuggestion.deleteMany();
  await prisma.pricingRule.deleteMany();
  await prisma.localEvent.deleteMany();
  await prisma.taxRemittanceReport.deleteMany();
  await prisma.tassaDiSoggiorno.deleteMany();
  await prisma.municipalityTaxRule.deleteMany();
  await prisma.communicationLog.deleteMany();
  await prisma.communicationRule.deleteMany();
  await prisma.communicationTemplate.deleteMany();
  await prisma.channelConflict.deleteMany();
  await prisma.iCalEvent.deleteMany();
  await prisma.iCalFeed.deleteMany();
  await prisma.guestDocument.deleteMany();
  await prisma.guest.deleteMany();
  await prisma.alloggiatiFilng.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.complianceCheckItem.deleteMany();
  await prisma.safetyCheckItem.deleteMany();
  await prisma.compliance.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.property.deleteMany();
  await prisma.account.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();

  const [demoPasswordHash, cleanerOnePasswordHash, cleanerTwoPasswordHash] = await Promise.all([
    hashPassword("demo12345"),
    hashPassword("marta12345"),
    hashPassword("luca12345"),
  ]);

  // Create demo user
  const user = await prisma.user.create({
    data: {
      id: "user-demo",
      email: "demo@ospitefacile.it",
      name: "Marco Verdi",
      passwordHash: demoPasswordHash,
      role: "owner",
      planTier: "host",
      trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  // Create cleaner user
  const cleanerUser1 = await prisma.user.create({
    data: {
      id: "user-cleaner-marta",
      email: "marta@pulitoforli.it",
      name: "Marta Casadei",
      passwordHash: cleanerOnePasswordHash,
      role: "cleaner",
      planTier: "starter",
    },
  });

  const cleanerUser2 = await prisma.user.create({
    data: {
      id: "user-cleaner-luca",
      email: "luca@cleanhill.it",
      name: "Luca Monti",
      passwordHash: cleanerTwoPasswordHash,
      role: "cleaner",
      planTier: "starter",
    },
  });

  // Create properties
  const prop1 = await prisma.property.create({
    data: {
      id: "centro-storico",
      userId: user.id,
      name: "Appartamento Centro Storico",
      address: "Via delle Torri 18, Forlì",
      city: "Forlì",
      province: "FC",
      status: "occupato",
      nightlyRate: 92,
      weekendRate: 108,
      minNights: 2,
      cleaningFee: 35,
      smartPricing: "+12% nei weekend ed eventi fieristici",
      occupancyRate: 84,
      monthlyRevenue: 2840,
      description: "Trilocale elegante nel cuore di Forlì, ideale per ospiti business e soggiorni culturali vicino a Piazza Saffi.",
      cinCode: "IT040012C2F4L8P9Q",
      cinStatus: "Registrato",
      istatStatus: "Inviato",
      photos: JSON.stringify(["Soggiorno luminoso", "Camera matrimoniale", "Cucina attrezzata"]),
      channels: JSON.stringify([
        { name: "Airbnb", active: true },
        { name: "Booking.com", active: true },
        { name: "Sito diretto", active: true },
      ]),
    },
  });

  const prop2 = await prisma.property.create({
    data: {
      id: "bilocale-stazione",
      userId: user.id,
      name: "Bilocale Stazione",
      address: "Viale della Libertà 42, Forlì",
      city: "Forlì",
      province: "FC",
      status: "pulizia",
      nightlyRate: 74,
      weekendRate: 86,
      minNights: 1,
      cleaningFee: 28,
      smartPricing: "+8% nelle giornate di alta domanda",
      occupancyRate: 71,
      monthlyRevenue: 1960,
      description: "Bilocale pratico per soggiorni brevi con self check-in, perfetto per chi arriva in treno o per trasferte veloci.",
      cinCode: "IT040012C7N1R5T2V",
      cinStatus: "Registrato",
      istatStatus: "Da inviare",
      photos: JSON.stringify(["Ingresso smart lock", "Zona living", "Bagno rinnovato"]),
      channels: JSON.stringify([
        { name: "Airbnb", active: true },
        { name: "Booking.com", active: true },
        { name: "Sito diretto", active: true },
      ]),
    },
  });

  const prop3 = await prisma.property.create({
    data: {
      id: "casa-collina-bertinoro",
      userId: user.id,
      name: "Casa Collina Bertinoro",
      address: "Via Cellaimo 7, Bertinoro (FC)",
      city: "Bertinoro",
      province: "FC",
      status: "libero",
      nightlyRate: 118,
      weekendRate: 138,
      minNights: 2,
      cleaningFee: 48,
      smartPricing: "+15% per ponti e prenotazioni last minute premium",
      occupancyRate: 63,
      monthlyRevenue: 2430,
      description: "Casa indipendente sulle colline di Bertinoro con vista panoramica, richiesta da famiglie e gruppi per weekend lenti.",
      cinCode: "IT040005C8Z2M4K6R",
      cinStatus: "Registrato",
      istatStatus: "Inviato",
      photos: JSON.stringify(["Vista sulle colline", "Portico esterno", "Camera family"]),
      channels: JSON.stringify([
        { name: "Airbnb", active: true },
        { name: "Booking.com", active: true },
        { name: "Sito diretto", active: true },
      ]),
    },
  });

  // All dates below are relative to today for realistic demo data
  const today = new Date();

  // Create compliance records — deadlines relative to today
  const compDeadline1 = addDays(today, 3);
  const compDeadline2 = addDays(today, 5);
  const compDeadline3 = addDays(today, 7);
  const fmtDeadline = (d: Date) => {
    const months = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
    return `${d.getDate()} ${months[d.getMonth()]}`;
  };

  await prisma.compliance.createMany({
    data: [
      {
        propertyId: prop1.id,
        cinCode: "IT040012C2F4L8P9Q",
        cinStatus: "Registrato",
        tassaRiscossa: 126,
        tassaDaVersare: 24,
        tassaScadenza: fmtDeadline(compDeadline1),
        istatStatus: "Inviato",
      },
      {
        propertyId: prop2.id,
        cinCode: "IT040012C7N1R5T2V",
        cinStatus: "Registrato",
        tassaRiscossa: 84,
        tassaDaVersare: 18,
        tassaScadenza: fmtDeadline(compDeadline2),
        istatStatus: "Da inviare",
      },
      {
        propertyId: prop3.id,
        cinCode: "IT040005C8Z2M4K6R",
        cinStatus: "Registrato",
        tassaRiscossa: 60,
        tassaDaVersare: 32,
        tassaScadenza: fmtDeadline(compDeadline3),
        istatStatus: "Inviato",
      },
    ],
  });

  // Safety checklists
  const safetyItems = [
    { propertyId: prop1.id, label: "Estintore presente", completed: true },
    { propertyId: prop1.id, label: "Rilevatore CO attivo", completed: true },
    { propertyId: prop1.id, label: "Numeri emergenza esposti", completed: true },
    { propertyId: prop2.id, label: "Estintore presente", completed: true },
    { propertyId: prop2.id, label: "Rilevatore CO attivo", completed: false },
    { propertyId: prop2.id, label: "Numeri emergenza esposti", completed: true },
    { propertyId: prop3.id, label: "Estintore presente", completed: true },
    { propertyId: prop3.id, label: "Rilevatore CO attivo", completed: true },
    { propertyId: prop3.id, label: "Numeri emergenza esposti", completed: true },
  ];
  await prisma.safetyCheckItem.createMany({ data: safetyItems });

  // Compliance checklists
  const complianceItems = [
    { propertyId: prop1.id, label: "CIN registrato", completed: true },
    { propertyId: prop1.id, label: "Alloggiati Web attivo", completed: true },
    { propertyId: prop1.id, label: "Kit emergenza esposto", completed: true },
    { propertyId: prop1.id, label: "Registro tassa di soggiorno aggiornato", completed: true },
    { propertyId: prop2.id, label: "CIN registrato", completed: true },
    { propertyId: prop2.id, label: "Alloggiati Web attivo", completed: true },
    { propertyId: prop2.id, label: "Estintore revisionato", completed: true },
    { propertyId: prop2.id, label: "Promemoria ISTAT mensile", completed: false },
    { propertyId: prop3.id, label: "CIN registrato", completed: true },
    { propertyId: prop3.id, label: "Alloggiati Web attivo", completed: false },
    { propertyId: prop3.id, label: "Numeri emergenza esposti", completed: true },
    { propertyId: prop3.id, label: "Rilevatore CO verificato", completed: true },
  ];
  await prisma.complianceCheckItem.createMany({ data: complianceItems });

  // Create bookings — dates are relative to today for realistic demo data

  // bk1: active booking (started yesterday, ends in 2 days) — current guest
  const bk1 = await prisma.booking.create({
    data: {
      id: "bk-001",
      propertyId: prop1.id,
      guestName: "Giulia Rossi",
      guestEmail: "giulia@example.com",
      startDate: toDateStr(addDays(today, -1)),
      endDate: toDateStr(addDays(today, 2)),
      channel: "Airbnb",
      checkInTime: "15:00",
      checkoutTime: "10:00",
      checkInStatus: "Confermato",
      documents: "Ricevuti",
      totalAmount: 312,
      guests: 2,
    },
  });

  // bk2: active booking (started yesterday, ends tomorrow) — current guest
  const bk2 = await prisma.booking.create({
    data: {
      id: "bk-002",
      propertyId: prop2.id,
      guestName: "Thomas Weber",
      guestEmail: "thomas@example.de",
      startDate: toDateStr(addDays(today, -1)),
      endDate: toDateStr(addDays(today, 1)),
      channel: "Booking.com",
      checkInTime: "16:30",
      checkoutTime: "10:30",
      checkInStatus: "Self check-in inviato",
      documents: "Da verificare",
      totalAmount: 176,
      guests: 1,
    },
  });

  // bk3: upcoming check-in (arrives in 2 days)
  const bk3 = await prisma.booking.create({
    data: {
      id: "bk-003",
      propertyId: prop3.id,
      guestName: "Elena Bianchi",
      guestEmail: "elena@example.com",
      startDate: toDateStr(addDays(today, 2)),
      endDate: toDateStr(addDays(today, 5)),
      channel: "Sito diretto",
      checkInTime: "15:30",
      checkoutTime: "10:00",
      checkInStatus: "Confermato",
      documents: "Ricevuti",
      totalAmount: 468,
      guests: 4,
    },
  });

  // bk4: upcoming (arrives in 5 days) — documents missing
  const bk4 = await prisma.booking.create({
    data: {
      id: "bk-004",
      propertyId: prop1.id,
      guestName: "Marco De Santis",
      guestEmail: "marco@example.com",
      startDate: toDateStr(addDays(today, 5)),
      endDate: toDateStr(addDays(today, 8)),
      channel: "Airbnb",
      checkInTime: "14:30",
      checkoutTime: "10:00",
      checkInStatus: "In attesa documenti",
      documents: "Mancanti",
      totalAmount: 348,
      guests: 2,
    },
  });

  // bk5: upcoming (arrives in 7 days)
  const bk5 = await prisma.booking.create({
    data: {
      id: "bk-005",
      propertyId: prop2.id,
      guestName: "Sofia Neri",
      guestEmail: "sofia@example.com",
      startDate: toDateStr(addDays(today, 7)),
      endDate: toDateStr(addDays(today, 10)),
      channel: "Booking.com",
      checkInTime: "17:00",
      checkoutTime: "10:00",
      checkInStatus: "Confermato",
      documents: "Ricevuti",
      totalAmount: 248,
      guests: 2,
    },
  });

  // bk6: past booking (completed 5 days ago) — for history
  await prisma.booking.create({
    data: {
      id: "bk-006",
      propertyId: prop3.id,
      guestName: "Anna Conti",
      guestEmail: "anna.conti@example.com",
      startDate: toDateStr(addDays(today, -8)),
      endDate: toDateStr(addDays(today, -5)),
      channel: "Airbnb",
      checkInTime: "14:00",
      checkoutTime: "10:00",
      checkInStatus: "Confermato",
      documents: "Ricevuti",
      totalAmount: 402,
      guests: 3,
    },
  });

  // bk7: past booking (completed 3 days ago)
  await prisma.booking.create({
    data: {
      id: "bk-007",
      propertyId: prop1.id,
      guestName: "Pierre Dupont",
      guestEmail: "pierre@example.fr",
      startDate: toDateStr(addDays(today, -6)),
      endDate: toDateStr(addDays(today, -3)),
      channel: "Booking.com",
      checkInTime: "15:00",
      checkoutTime: "10:00",
      checkInStatus: "Confermato",
      documents: "Ricevuti",
      totalAmount: 276,
      guests: 2,
    },
  });

  // Communication logs
  const commLogs = [
    { bookingId: bk1.id, channel: "in_app", note: "Messaggio di benvenuto inviato con guida parcheggio.", timestamp: relativeTimestamp(-2, "18:20") },
    { bookingId: bk1.id, channel: "in_app", note: "Confermata fascia oraria di arrivo alle 17:30.", timestamp: relativeTimestamp(-1, "09:10") },
    { bookingId: bk2.id, channel: "in_app", note: "Inviato codice smart lock e video tutorial accesso.", timestamp: relativeTimestamp(-2, "20:05") },
    { bookingId: bk2.id, channel: "in_app", note: "Richiesta foto documento prima dell'arrivo.", timestamp: relativeTimestamp(-1, "08:45") },
    { bookingId: bk3.id, channel: "in_app", note: "Ricevuto acconto e inviata conferma prenotazione diretta.", timestamp: relativeTimestamp(-3, "16:00") },
    { bookingId: bk3.id, channel: "in_app", note: "Condivisa guida casa e contatto assistenza locale.", timestamp: relativeTimestamp(-1, "11:30") },
    { bookingId: bk4.id, channel: "in_app", note: "Prenotazione confermata, inviato modulo registrazione ospiti.", timestamp: relativeTimestamp(-2, "12:50") },
    { bookingId: bk5.id, channel: "in_app", note: "Ospite interessata al late check-out, risposta inviata.", timestamp: relativeTimestamp(-1, "10:00") },
  ];
  await prisma.communicationLog.createMany({ data: commLogs });

  // Alloggiati filings
  await prisma.alloggiatiFilng.createMany({
    data: [
      { bookingId: bk1.id, status: "Inviato", filedAt: addDays(today, -1), receiptUrl: "RIC-001" },
      { bookingId: bk2.id, status: "Programmato" },
      { bookingId: bk3.id, status: "Da inviare" },
      { bookingId: bk4.id, status: "Da inviare" },
      { bookingId: bk5.id, status: "Programmato" },
    ],
  });

  // Tassa di soggiorno records
  await prisma.tassaDiSoggiorno.createMany({
    data: [
      { bookingId: bk1.id, municipality: "Forlì", ratePerPerson: 2.0, totalGuests: 2, nights: 3, totalTax: 12, status: "Incassata", collectedAt: addDays(today, -1) },
      { bookingId: bk2.id, municipality: "Forlì", ratePerPerson: 2.0, totalGuests: 1, nights: 2, totalTax: 4, status: "Da riscuotere" },
      { bookingId: bk3.id, municipality: "Bertinoro", ratePerPerson: 1.5, totalGuests: 4, nights: 3, totalTax: 18, status: "Da riscuotere" },
      { bookingId: bk4.id, municipality: "Forlì", ratePerPerson: 2.0, totalGuests: 2, nights: 3, totalTax: 12, status: "Da riscuotere" },
      { bookingId: bk5.id, municipality: "Forlì", ratePerPerson: 2.0, totalGuests: 2, nights: 3, totalTax: 12, status: "Da riscuotere" },
    ],
  });

  // Municipality tax rules
  for (const rule of DEFAULT_TAX_RULES) {
    await prisma.municipalityTaxRule.create({ data: rule });
  }

  // Local events for pricing
  for (const event of ROMAGNA_EVENTS) {
    await prisma.localEvent.create({ data: event });
  }

  // Communication templates
  for (const tmpl of DEFAULT_TEMPLATES) {
    await prisma.communicationTemplate.create({
      data: {
        name: `${tmpl.trigger}_${tmpl.language}`,
        trigger: tmpl.trigger,
        channel: "email",
        language: tmpl.language,
        subject: tmpl.subject,
        body: tmpl.body,
      },
    });
  }

  // iCal feeds
  await prisma.iCalFeed.createMany({
    data: [
      { propertyId: prop1.id, channel: "Airbnb", direction: "import", feedUrl: "https://www.airbnb.com/calendar/ical/centro-storico.ics" },
      { propertyId: prop1.id, channel: "Booking.com", direction: "import", feedUrl: "https://admin.booking.com/ical/centro-storico" },
      { propertyId: prop2.id, channel: "Airbnb", direction: "import", feedUrl: "https://www.airbnb.com/calendar/ical/bilocale-stazione.ics" },
      { propertyId: prop3.id, channel: "Airbnb", direction: "import", feedUrl: "https://www.airbnb.com/calendar/ical/casa-collina.ics" },
    ],
  });

  // Pricing rules
  await prisma.pricingRule.createMany({
    data: [
      { propertyId: prop1.id, name: "Weekend", type: "weekend_uplift", adjustment: 15, isPercent: true, conditions: JSON.stringify({ daysOfWeek: [5, 6] }), priority: 1 },
      { propertyId: prop1.id, name: "Last minute", type: "last_minute", adjustment: -10, isPercent: true, conditions: JSON.stringify({ daysBeforeCheckIn: { min: 0, max: 2 } }), priority: 2 },
      { propertyId: prop2.id, name: "Weekend", type: "weekend_uplift", adjustment: 12, isPercent: true, conditions: JSON.stringify({ daysOfWeek: [5, 6] }), priority: 1 },
      { propertyId: prop3.id, name: "Weekend", type: "weekend_uplift", adjustment: 18, isPercent: true, conditions: JSON.stringify({ daysOfWeek: [5, 6] }), priority: 1 },
      { propertyId: prop3.id, name: "Alta stagione", type: "seasonal", adjustment: 20, isPercent: true, conditions: JSON.stringify({ dateRange: { start: "06-15", end: "09-15" } }), priority: 3 },
    ],
  });

  // Cleaner profiles
  const cleaner1 = await prisma.cleanerProfile.create({
    data: {
      userId: cleanerUser1.id,
      phone: "+39 347 555 0184",
      avgCleaningTime: 90,
      rating: 4.8,
      totalCleanings: 156,
    },
  });

  const cleaner2 = await prisma.cleanerProfile.create({
    data: {
      userId: cleanerUser2.id,
      phone: "+39 348 555 0241",
      avgCleaningTime: 120,
      rating: 4.6,
      totalCleanings: 89,
    },
  });

  // Cleaner assignments
  await prisma.cleanerAssignment.createMany({
    data: [
      { cleanerId: cleaner1.id, propertyId: prop1.id },
      { cleanerId: cleaner1.id, propertyId: prop2.id },
      { cleanerId: cleaner2.id, propertyId: prop3.id },
    ],
  });

  // Cleaning tasks
  await prisma.cleaningTask.createMany({
    data: [
      {
        propertyId: prop2.id,
        cleanerId: cleaner1.id,
        status: "pending",
        checkoutTime: "10:30",
        checklist: JSON.stringify([
          { task: "Cambio biancheria", done: false },
          { task: "Rifornimento kit bagno", done: false },
          { task: "Controllo smart lock", done: false },
        ]),
      },
      {
        propertyId: prop1.id,
        cleanerId: cleaner1.id,
        status: "pending",
        checkoutTime: "10:00",
        checklist: JSON.stringify([
          { task: "Lavaggio stoviglie", done: false },
          { task: "Set fotografico rapido", done: false },
          { task: "Controllo minibar", done: false },
        ]),
      },
      {
        propertyId: prop3.id,
        cleanerId: cleaner2.id,
        status: "pending",
        checkoutTime: "10:00",
        checklist: JSON.stringify([
          { task: "Riordino portico", done: false },
          { task: "Check barbecue", done: false },
          { task: "Ripristino welcome kit", done: false },
        ]),
      },
    ],
  });

  // Subscription
  await prisma.subscription.create({
    data: {
      userId: user.id,
      planTier: "host",
      status: "trialing",
      trialEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      propertyLimit: 10,
    },
  });

  // Booking site for one property
  await prisma.bookingSite.create({
    data: {
      userId: user.id,
      propertyId: prop3.id,
      slug: "casa-collina-bertinoro",
      template: "modern",
      isPublished: true,
      heroTitle: "Casa Collina Bertinoro",
      heroSubtitle: "Un rifugio panoramico sulle colline romagnole",
      primaryColor: "#4f46e5",
      contactEmail: "info@casacollinabertinoro.it",
      contactPhone: "+39 347 555 0100",
      seoTitle: "Casa Collina Bertinoro - Affitto vacanze sulle colline",
      seoDescription: "Casa indipendente con vista panoramica a Bertinoro. Perfetta per famiglie e gruppi. Prenota direttamente e risparmia.",
      galleryPhotos: JSON.stringify(["Vista sulle colline", "Portico esterno", "Camera family", "Cucina rustica"]),
      amenities: JSON.stringify(["WiFi", "Parcheggio", "Giardino", "Barbecue", "Lavatrice", "Aria condizionata"]),
      houseRules: "Check-in dalle 15:30. No fumo all'interno. Animali ammessi su richiesta.",
    },
  });

  console.log("✅ Database seeded successfully!");
  console.log(`   - 1 owner user (demo@ospitefacile.it)`);
  console.log(`   - 2 cleaner users`);
  console.log(`   - 3 properties`);
  console.log(`   - 7 bookings (2 past, 2 active, 3 upcoming)`);
  console.log(`   - Tax rules, events, templates, and more`);
  console.log(`   - All dates relative to today: ${toDateStr(today)}`);
}

seed()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
