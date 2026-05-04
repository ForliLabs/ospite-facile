// Feature 32: Live Data Hydration Layer
// Replaces hardcoded sample data with real Prisma queries for dashboard pages

import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";

// --- Revenue Intelligence Hydration ---

export async function getRevenueMetrics(userId: string, period?: string) {
  try {
    const properties = await prisma.property.findMany({
      where: { userId },
      select: { id: true, name: true },
    });

    const propertyIds = properties.map(p => p.id);
    if (propertyIds.length === 0) {
      return { properties: [], snapshots: [], totals: emptyRevenueTotals() };
    }

    const currentPeriod = period ?? new Date().toISOString().slice(0, 7);
    const snapshots = await prisma.revenueSnapshot.findMany({
      where: { propertyId: { in: propertyIds } },
      orderBy: { period: "desc" },
      take: 100,
    });

    const currentSnapshots = snapshots.filter(s => s.period === currentPeriod);
    const totals = currentSnapshots.reduce(
      (acc, s) => ({
        totalRevenue: acc.totalRevenue + s.totalRevenue,
        otaCommissions: acc.otaCommissions + s.otaCommissions,
        cleaningCosts: acc.cleaningCosts + s.cleaningCosts,
        maintenanceCosts: acc.maintenanceCosts + s.maintenanceCosts,
        netRevenue: acc.netRevenue + s.netRevenue,
        taxCollected: acc.taxCollected + s.taxCollected,
        totalNights: acc.totalNights + s.totalNights,
        bookedNights: acc.bookedNights + s.bookedNights,
      }),
      emptyRevenueTotals()
    );

    return { properties, snapshots, totals };
  } catch {
    return { properties: [], snapshots: [], totals: emptyRevenueTotals() };
  }
}

function emptyRevenueTotals() {
  return {
    totalRevenue: 0,
    otaCommissions: 0,
    cleaningCosts: 0,
    maintenanceCosts: 0,
    netRevenue: 0,
    taxCollected: 0,
    totalNights: 0,
    bookedNights: 0,
  };
}

// --- Calendar Command Center Hydration ---

export async function getCalendarData(userId: string) {
  try {
    const properties = await prisma.property.findMany({
      where: { userId },
      include: {
        bookings: {
          orderBy: { startDate: "asc" },
          take: 100,
        },
        cleaningTasks: {
          where: { status: { not: "completed" } },
          orderBy: { scheduledAt: "asc" },
          take: 50,
        },
      },
    });

    const calendarBlocks = await prisma.calendarBlock.findMany({
      where: { propertyId: { in: properties.map(p => p.id) } },
    });

    return { properties, calendarBlocks };
  } catch {
    return { properties: [], calendarBlocks: [] };
  }
}

// --- Owner Reports Hydration ---

export async function getOwnerReportsData(userId: string) {
  try {
    const ownerProfiles = await prisma.ownerProfile.findMany({
      where: { managerId: userId },
      include: {
        reports: { orderBy: { period: "desc" }, take: 12 },
        invoices: { orderBy: { period: "desc" }, take: 12 },
      },
    });

    return { ownerProfiles };
  } catch {
    return { ownerProfiles: [] };
  }
}

// --- Dashboard Overview Hydration ---

export async function getDashboardOverview(userId: string): Promise<DashboardOverviewData> {
  if (!userId) {
    return emptyDashboardOverview();
  }

  try {
    const { properties, propertyIds, propertyMap } = await getUserProperties(userId);
    const unreadNotifications = await prisma.notification.findMany({
      where: { userId, readAt: null },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    if (propertyIds.length === 0) {
      return {
        ...emptyDashboardOverview(),
        stats: {
          ...emptyDashboardOverview().stats,
          unreadNotifications: unreadNotifications.length,
        },
        unreadNotificationsList: unreadNotifications.map(mapNotification),
      };
    }

    const today = getToday();
    const currentPeriod = getCurrentPeriod();
    const nextWeek = addDays(today, 7);

    const [recentBookings, activeBookings, upcomingCheckIns, revenueSnapshot, monthBookings, cleaningTasks, maintenanceTickets, complianceDeadlines] =
      await Promise.all([
        prisma.booking.findMany({
          where: { propertyId: { in: propertyIds } },
          include: {
            property: { select: { name: true } },
            alloggiatiFiling: { select: { status: true } },
            tassaRecord: { select: { status: true, totalTax: true } },
            guestDocuments: { select: { id: true, status: true } },
          },
          orderBy: { startDate: "asc" },
          take: 5,
        }),
        prisma.booking.count({
          where: {
            propertyId: { in: propertyIds },
            startDate: { lte: today },
            endDate: { gte: today },
          },
        }),
        prisma.booking.count({
          where: {
            propertyId: { in: propertyIds },
            startDate: { gte: today, lte: nextWeek },
          },
        }),
        prisma.revenueSnapshot.aggregate({
          where: {
            propertyId: { in: propertyIds },
            period: currentPeriod,
          },
          _sum: { totalRevenue: true },
        }),
        prisma.booking.aggregate({
          where: {
            propertyId: { in: propertyIds },
            startDate: { gte: `${currentPeriod}-01`, lte: endOfMonth(currentPeriod) },
          },
          _sum: { totalAmount: true },
        }),
        prisma.cleaningTask.findMany({
          where: {
            property: { userId },
            status: { in: ["pending", "notified", "in_progress", "photos_uploaded", "verified"] },
          },
          include: {
            property: { select: { name: true } },
            cleaner: {
              include: {
                user: {
                  select: { name: true, email: true },
                },
              },
            },
          },
          orderBy: { scheduledAt: "asc" },
          take: 5,
        }),
        prisma.maintenanceTicket.findMany({
          where: {
            propertyId: { in: propertyIds },
            status: { in: ["open", "assigned", "in_progress"] },
          },
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
        prisma.complianceDeadline.findMany({
          where: {
            propertyId: { in: propertyIds },
            status: { in: ["pending", "overdue"] },
          },
          orderBy: { dueDate: "asc" },
          take: 10,
        }),
      ]);

    const revenueThisMonth =
      revenueSnapshot._sum.totalRevenue ??
      monthBookings._sum.totalAmount ??
      properties.reduce((total, property) => total + property.monthlyRevenue, 0);

    const avgOccupancy = properties.length > 0
      ? roundToTwo(properties.reduce((total, property) => total + property.occupancyRate, 0) / properties.length)
      : 0;

    const urgentMaintenance = maintenanceTickets
      .filter((ticket) => ticket.urgency === "emergency" || ticket.urgency === "high")
      .map((ticket) => mapMaintenanceTicket(ticket, propertyMap));

    return {
      stats: {
        totalProperties: properties.length,
        activeBookings,
        upcomingCheckIns,
        revenueThisMonth,
        pendingCompliance: complianceDeadlines.length,
        unreadNotifications: unreadNotifications.length,
        avgOccupancy,
        pendingCleanings: cleaningTasks.length,
        openMaintenance: maintenanceTickets.length,
        upcomingDeadlines: complianceDeadlines.length,
        totalRevenue: revenueThisMonth,
      },
      recentBookings: recentBookings.map(mapBooking),
      upcomingCleanings: cleaningTasks.map(mapCleaningTask),
      urgentMaintenance,
      properties: properties.map(mapOverviewProperty),
      unreadNotificationsList: unreadNotifications.map(mapNotification),
    };
  } catch {
    return emptyDashboardOverview();
  }
}

// --- Guest Management Hydration ---

export async function getGuestsData(userId: string) {
  try {
    const properties = await prisma.property.findMany({
      where: { userId },
      select: { id: true },
    });

    const propertyIds = properties.map(p => p.id);
    const bookings = await prisma.booking.findMany({
      where: { propertyId: { in: propertyIds } },
      orderBy: { startDate: "desc" },
      take: 50,
      include: {
        property: { select: { name: true } },
        guestDocuments: true,
      },
    });

    const guests = await prisma.guest.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return { bookings, guests };
  } catch {
    return { bookings: [], guests: [] };
  }
}

// --- Maintenance Hydration ---

export async function getMaintenanceData(userId: string) {
  try {
    const properties = await prisma.property.findMany({
      where: { userId },
      select: { id: true, name: true },
    });

    const propertyIds = properties.map(p => p.id);
    const tickets = await prisma.maintenanceTicket.findMany({
      where: { propertyId: { in: propertyIds } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const vendors = await prisma.maintenanceVendor.findMany({
      orderBy: { rating: "desc" },
    });

    const preventive = await prisma.preventiveMaintenance.findMany({
      where: { propertyId: { in: propertyIds } },
    });

    return { properties, tickets, vendors, preventive };
  } catch {
    return { properties: [], tickets: [], vendors: [], preventive: [] };
  }
}

// --- Inventory Hydration ---

export async function getInventoryData(userId: string) {
  try {
    const properties = await prisma.property.findMany({
      where: { userId },
      select: { id: true, name: true },
    });

    const propertyIds = properties.map(p => p.id);
    const items = await prisma.inventoryItem.findMany({
      where: { propertyId: { in: propertyIds } },
      include: { logs: { orderBy: { createdAt: "desc" }, take: 5 } },
    });

    return { properties, items };
  } catch {
    return { properties: [], items: [] };
  }
}

// --- Reviews Hydration ---

export async function getReviewsData(userId: string) {
  try {
    const properties = await prisma.property.findMany({
      where: { userId },
      select: { id: true, name: true },
    });

    const propertyIds = properties.map(p => p.id);
    const reviews = await prisma.guestReview.findMany({
      where: { propertyId: { in: propertyIds } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const templates = await prisma.reviewTemplate.findMany();

    const avgRating = reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

    const sentimentCounts = {
      positive: reviews.filter(r => r.sentiment === "positive").length,
      neutral: reviews.filter(r => r.sentiment === "neutral").length,
      negative: reviews.filter(r => r.sentiment === "negative").length,
    };

    return { reviews, templates, avgRating, sentimentCounts, properties };
  } catch {
    return { reviews: [], templates: [], avgRating: 0, sentimentCounts: { positive: 0, neutral: 0, negative: 0 }, properties: [] };
  }
}

// --- ISTAT Hydration ---

export async function getIstatData(userId: string) {
  try {
    const properties = await prisma.property.findMany({
      where: { userId },
      select: { id: true, name: true },
    });

    const propertyIds = properties.map(p => p.id);
    const reports = await prisma.istatReport.findMany({
      where: { propertyId: { in: propertyIds } },
      orderBy: { period: "desc" },
      take: 24,
    });

    const benchmarks = await prisma.istatBenchmark.findMany({
      orderBy: { period: "desc" },
      take: 12,
    });

    const deadlines = await prisma.complianceDeadline.findMany({
      where: {
        propertyId: { in: propertyIds },
        type: "istat_monthly",
      },
      orderBy: { dueDate: "asc" },
      take: 6,
    });

    return { reports, benchmarks, deadlines, properties };
  } catch {
    return { reports: [], benchmarks: [], deadlines: [], properties: [] };
  }
}

export interface CleaningChecklistEntry {
  label: string;
  completed: boolean;
}

export interface DashboardOverviewProperty {
  id: string;
  name: string;
  city: string;
  province: string;
  status: string;
  nightlyRate: number;
  occupancyRate: number;
  monthlyRevenue: number;
}

export interface DashboardBooking {
  id: string;
  propertyId: string;
  propertyName: string;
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
  alloggiatiStatus: string;
  totalAmount: number;
  guests: number;
  taxStatus: string;
  taxAmount: number;
  documentCount: number;
}

export interface CleaningScheduleItem {
  id: string;
  propertyId: string;
  propertyName: string;
  cleanerId: string | null;
  cleanerName: string | null;
  cleanerPhone: string | null;
  cleanerEmail: string | null;
  scheduledAt: string | null;
  status: string;
  checkoutTime: string;
  notes: string;
  checklist: CleaningChecklistEntry[];
}

export interface MaintenanceTicketItem {
  id: string;
  propertyId: string;
  propertyName: string;
  category: string;
  urgency: string;
  title: string;
  description: string;
  status: string;
  estimatedCost: number | null;
  actualCost: number | null;
  scheduledFor: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface DashboardNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  priority: string;
  actionUrl: string | null;
  createdAt: string;
}

export interface DashboardOverviewStats {
  totalProperties: number;
  activeBookings: number;
  upcomingCheckIns: number;
  revenueThisMonth: number;
  pendingCompliance: number;
  unreadNotifications: number;
  avgOccupancy: number;
  pendingCleanings: number;
  openMaintenance: number;
  upcomingDeadlines: number;
  totalRevenue: number;
}

export interface DashboardOverviewData {
  stats: DashboardOverviewStats;
  recentBookings: DashboardBooking[];
  upcomingCleanings: CleaningScheduleItem[];
  urgentMaintenance: MaintenanceTicketItem[];
  properties: DashboardOverviewProperty[];
  unreadNotificationsList: DashboardNotification[];
}

export interface PropertyWithStats extends DashboardOverviewProperty {
  bookingCount: number;
  revenue: number;
  nextCheckIn: string | null;
  channels: string[];
}

export interface BookingsForPropertyFilters {
  userId?: string;
  page?: number;
  pageSize?: number;
  search?: string;
  channel?: string;
  status?: "active" | "upcoming" | "completed";
  startDate?: string;
  endDate?: string;
}

export interface PaginatedBookingsResult {
  items: DashboardBooking[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface GuestDocumentSummary {
  id: string;
  type: string;
  status: string;
  number: string;
}

export interface GuestListItem {
  id: string;
  guestId: string | null;
  fullName: string;
  email: string;
  phone: string;
  nationality: string;
  documentStatus: string;
  bookingsCount: number;
  properties: string[];
  lastStayEndDate: string | null;
  nextStayStartDate: string | null;
  documents: GuestDocumentSummary[];
}

export interface PropertyComplianceStatus {
  propertyId: string;
  propertyName: string;
  city: string;
  province: string;
  cinCode: string;
  cinStatus: string;
  istatStatus: string;
  tassaRiscossa: number;
  tassaDaVersare: number;
  tassaScadenza: string;
  completedSafetyChecks: number;
  totalSafetyChecks: number;
  completedComplianceChecks: number;
  totalComplianceChecks: number;
  pendingDeadlines: Array<{
    id: string;
    type: string;
    description: string;
    dueDate: string;
    status: string;
  }>;
}

export interface RevenueAnalyticsData {
  period: string;
  totalRevenue: number;
  totalBookings: number;
  revenueByProperty: Array<{
    propertyId: string;
    propertyName: string;
    revenue: number;
    bookings: number;
  }>;
  revenueByChannel: Array<{
    channel: string;
    revenue: number;
    bookings: number;
  }>;
  revenueByMonth: Array<{
    month: string;
    revenue: number;
    bookings: number;
  }>;
}

export type CalendarEventType = "booking" | "cleaning" | "block" | "maintenance";

export interface CalendarEventItem {
  id: string;
  propertyId: string;
  propertyName: string;
  type: CalendarEventType;
  title: string;
  startDate: string;
  endDate: string;
  status: string;
  channel: string | null;
  notes: string;
}

export interface CommunicationHistoryItem {
  id: string;
  bookingId: string;
  propertyId: string;
  propertyName: string;
  guestName: string;
  channel: string;
  direction: string;
  subject: string;
  body: string;
  status: string;
  note: string;
  timestamp: string;
}

export interface ReviewsSummaryData {
  averageRating: number;
  totalReviews: number;
  ratingBreakdown: Record<string, number>;
  reviews: Array<{
    id: string;
    propertyId: string;
    propertyName: string;
    guestName: string;
    platform: string;
    rating: number;
    sentiment: string;
    reviewText: string;
    responseText: string | null;
    respondedAt: string | null;
    receivedAt: string | null;
    requestedAt: string | null;
  }>;
}

export interface InventoryStatusData {
  summary: {
    total: number;
    low: number;
    out: number;
  };
  items: Array<{
    id: string;
    propertyId: string;
    propertyName: string;
    name: string;
    category: string;
    unit: string;
    currentLevel: string;
    reorderThreshold: number;
    costPerUnit: number;
    preferredSupplier: string;
    lastUpdated: string;
    recentLogs: Array<{
      id: string;
      action: string;
      quantity: number;
      cost: number;
      reportedBy: string;
      createdAt: string;
    }>;
  }>;
}

export interface TaxSummaryData {
  period: string;
  totalTax: number;
  collectedTax: number;
  pendingTax: number;
  remittedTax: number;
  byProperty: Array<{
    propertyId: string;
    propertyName: string;
    municipality: string;
    totalTax: number;
    collectedTax: number;
    pendingTax: number;
    remittedTax: number;
    records: number;
  }>;
  records: Array<{
    id: string;
    bookingId: string;
    propertyId: string;
    propertyName: string;
    municipality: string;
    totalTax: number;
    status: string;
    totalGuests: number;
    nights: number;
    collectedAt: string | null;
    remittedAt: string | null;
  }>;
  remittances: Array<{
    id: string;
    municipality: string;
    quarter: string;
    totalAmount: number;
    status: string;
    submittedAt: string | null;
  }>;
}

export interface IstatReportsData {
  summary: {
    totalReports: number;
    pendingReports: number;
    submittedReports: number;
    overdueDeadlines: number;
  };
  reports: Array<{
    id: string;
    propertyId: string;
    propertyName: string;
    period: string;
    totalArrivals: number;
    totalDepartures: number;
    totalNights: number;
    italianGuests: number;
    foreignGuests: number;
    status: string;
    submittedAt: string | null;
    deadline: {
      id: string;
      dueDate: string;
      status: string;
      description: string;
    } | null;
  }>;
}

type PropertyLookup = {
  id: string;
  name: string;
  city: string;
  province: string;
  status: string;
  nightlyRate: number;
  occupancyRate: number;
  monthlyRevenue: number;
  channels: string;
};

type BookingRecord = {
  id: string;
  propertyId: string;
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
  property?: { name: string } | null;
  alloggiatiFiling?: { status: string } | null;
  tassaRecord?: { status: string; totalTax: number } | null;
  guestDocuments?: Array<{ id: string; status: string }>;
};

export async function getPropertiesWithStats(userId: string): Promise<PropertyWithStats[]> {
  if (!userId) {
    return [];
  }

  try {
    const { properties, propertyIds } = await getUserProperties(userId);
    if (propertyIds.length === 0) {
      return [];
    }

    const currentPeriod = getCurrentPeriod();
    const [bookings, snapshots] = await Promise.all([
      prisma.booking.findMany({
        where: { propertyId: { in: propertyIds } },
        select: { propertyId: true, totalAmount: true, startDate: true },
        orderBy: { startDate: "asc" },
      }),
      prisma.revenueSnapshot.findMany({
        where: { propertyId: { in: propertyIds }, period: currentPeriod },
        select: { propertyId: true, totalRevenue: true, occupancyRate: true },
      }),
    ]);

    const bookingCounts = new Map<string, number>();
    const bookingRevenue = new Map<string, number>();
    const nextCheckInByProperty = new Map<string, string>();
    const today = getToday();

    for (const booking of bookings) {
      bookingCounts.set(booking.propertyId, (bookingCounts.get(booking.propertyId) ?? 0) + 1);
      bookingRevenue.set(booking.propertyId, (bookingRevenue.get(booking.propertyId) ?? 0) + booking.totalAmount);

      if (booking.startDate >= today && !nextCheckInByProperty.has(booking.propertyId)) {
        nextCheckInByProperty.set(booking.propertyId, booking.startDate);
      }
    }

    const snapshotByProperty = new Map(snapshots.map((snapshot) => [snapshot.propertyId, snapshot]));

    return properties.map((property) => {
      const parsedChannels = parsePropertyChannels(property.channels);
      const snapshot = snapshotByProperty.get(property.id);

      return {
        ...mapOverviewProperty(property),
        bookingCount: bookingCounts.get(property.id) ?? 0,
        revenue: snapshot?.totalRevenue ?? bookingRevenue.get(property.id) ?? property.monthlyRevenue,
        occupancyRate: snapshot?.occupancyRate ?? property.occupancyRate,
        nextCheckIn: nextCheckInByProperty.get(property.id) ?? null,
        channels: parsedChannels,
      };
    });
  } catch {
    return [];
  }
}

export async function getBookingsForProperty(
  propertyId: string,
  filters: BookingsForPropertyFilters = {}
): Promise<PaginatedBookingsResult> {
  const page = clampNumber(filters.page ?? 1, 1, Number.MAX_SAFE_INTEGER);
  const pageSize = clampNumber(filters.pageSize ?? 20, 1, 100);

  if (!propertyId || !filters.userId) {
    return emptyPaginatedBookings(page, pageSize);
  }

  try {
    const property = await prisma.property.findFirst({
      where: { id: propertyId, userId: filters.userId },
      select: { id: true },
    });

    if (!property) {
      return emptyPaginatedBookings(page, pageSize);
    }

    const where: Prisma.BookingWhereInput = { propertyId };
    const andFilters: Prisma.BookingWhereInput[] = [];
    const today = getToday();

    if (filters.search) {
      where.OR = [
        { guestName: { contains: filters.search } },
        { guestEmail: { contains: filters.search } },
        { guestPhone: { contains: filters.search } },
      ];
    }

    if (filters.channel) {
      where.channel = filters.channel;
    }

    if (filters.startDate) {
      andFilters.push({ startDate: { gte: filters.startDate } });
    }

    if (filters.endDate) {
      andFilters.push({ endDate: { lte: filters.endDate } });
    }

    if (filters.status === "active") {
      andFilters.push({ startDate: { lte: today } });
      andFilters.push({ endDate: { gte: today } });
    }

    if (filters.status === "upcoming") {
      andFilters.push({ startDate: { gt: today } });
    }

    if (filters.status === "completed") {
      andFilters.push({ endDate: { lt: today } });
    }

    if (andFilters.length > 0) {
      where.AND = andFilters;
    }

    const [total, bookings] = await Promise.all([
      prisma.booking.count({ where }),
      prisma.booking.findMany({
        where,
        include: {
          property: { select: { name: true } },
          alloggiatiFiling: { select: { status: true } },
          tassaRecord: { select: { status: true, totalTax: true } },
          guestDocuments: { select: { id: true, status: true } },
        },
        orderBy: { startDate: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      items: bookings.map(mapBooking),
      pagination: {
        page,
        pageSize,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
      },
    };
  } catch {
    return emptyPaginatedBookings(page, pageSize);
  }
}

export async function getGuestList(userId: string, search?: string): Promise<GuestListItem[]> {
  if (!userId) {
    return [];
  }

  try {
    const { propertyIds } = await getUserProperties(userId);
    if (propertyIds.length === 0) {
      return [];
    }

    const bookings = await prisma.booking.findMany({
      where: { propertyId: { in: propertyIds } },
      include: {
        property: { select: { name: true } },
        guestDocuments: {
          select: {
            id: true,
            status: true,
            type: true,
            number: true,
            guest: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
                nationality: true,
              },
            },
          },
        },
      },
      orderBy: { startDate: "desc" },
    });

    const guestsByKey = new Map<string, GuestListItem>();
    const today = getToday();

    for (const booking of bookings) {
      const primaryGuest = booking.guestDocuments.find((document) => document.guest)?.guest ?? null;
      const fullName = primaryGuest
        ? `${primaryGuest.firstName} ${primaryGuest.lastName}`.trim()
        : booking.guestName;
      const fallbackKey = booking.guestEmail || booking.guestPhone || booking.guestName || booking.id;
      const key = primaryGuest?.id ?? fallbackKey;
      const current = guestsByKey.get(key) ?? {
        id: key,
        guestId: primaryGuest?.id ?? null,
        fullName,
        email: primaryGuest?.email || booking.guestEmail,
        phone: primaryGuest?.phone || booking.guestPhone,
        nationality: primaryGuest?.nationality ?? "",
        documentStatus: "Nessun documento",
        bookingsCount: 0,
        properties: [],
        lastStayEndDate: null,
        nextStayStartDate: null,
        documents: [],
      };

      current.bookingsCount += 1;
      current.properties = uniqueStrings([...current.properties, booking.property.name]);
      current.documents = uniqueDocuments([
        ...current.documents,
        ...booking.guestDocuments.map((document) => ({
          id: document.id,
          type: document.type,
          status: document.status,
          number: document.number,
        })),
      ]);
      current.documentStatus = summarizeDocumentStatus(current.documents.map((document) => document.status));

      if (booking.endDate < today) {
        current.lastStayEndDate = maxDate(current.lastStayEndDate, booking.endDate);
      }

      if (booking.startDate >= today) {
        current.nextStayStartDate = minDate(current.nextStayStartDate, booking.startDate);
      }

      guestsByKey.set(key, current);
    }

    const normalizedSearch = search?.trim().toLowerCase();
    return Array.from(guestsByKey.values())
      .filter((guest) => {
        if (!normalizedSearch) {
          return true;
        }

        return [guest.fullName, guest.email, guest.phone, guest.nationality]
          .join(" ")
          .toLowerCase()
          .includes(normalizedSearch);
      })
      .sort((left, right) => left.fullName.localeCompare(right.fullName, "it"));
  } catch {
    return [];
  }
}

export async function getCleaningSchedule(userId: string): Promise<CleaningScheduleItem[]> {
  if (!userId) {
    return [];
  }

  try {
    const schedule = await prisma.cleaningTask.findMany({
      where: {
        property: { userId },
        status: { in: ["pending", "notified", "in_progress", "photos_uploaded", "verified"] },
      },
      include: {
        property: { select: { id: true, name: true } },
        cleaner: {
          include: {
            user: {
              select: { name: true, email: true },
            },
          },
        },
      },
      orderBy: { scheduledAt: "asc" },
      take: 100,
    });

    return schedule.map(mapCleaningTask);
  } catch {
    return [];
  }
}

export async function getComplianceStatus(userId: string): Promise<PropertyComplianceStatus[]> {
  if (!userId) {
    return [];
  }

  try {
    const properties = await prisma.property.findMany({
      where: { userId },
      include: {
        compliance: true,
        safetyChecklist: true,
        complianceChecklist: true,
      },
      orderBy: { name: "asc" },
    });

    if (properties.length === 0) {
      return [];
    }

    const deadlines = await prisma.complianceDeadline.findMany({
      where: {
        propertyId: { in: properties.map((property) => property.id) },
        status: { in: ["pending", "overdue"] },
      },
      orderBy: { dueDate: "asc" },
    });

    const deadlinesByProperty = groupBy(deadlines, (deadline) => deadline.propertyId);

    return properties.map((property) => {
      const compliance = property.compliance;
      const safetyCompleted = property.safetyChecklist.filter((item) => item.completed).length;
      const complianceCompleted = property.complianceChecklist.filter((item) => item.completed).length;

      return {
        propertyId: property.id,
        propertyName: property.name,
        city: property.city,
        province: property.province,
        cinCode: compliance?.cinCode || property.cinCode || "",
        cinStatus: compliance?.cinStatus || property.cinStatus || "In verifica",
        istatStatus: compliance?.istatStatus || property.istatStatus,
        tassaRiscossa: compliance?.tassaRiscossa ?? 0,
        tassaDaVersare: compliance?.tassaDaVersare ?? 0,
        tassaScadenza: compliance?.tassaScadenza ?? "",
        completedSafetyChecks: safetyCompleted,
        totalSafetyChecks: property.safetyChecklist.length,
        completedComplianceChecks: complianceCompleted,
        totalComplianceChecks: property.complianceChecklist.length,
        pendingDeadlines: (deadlinesByProperty.get(property.id) ?? []).map((deadline) => ({
          id: deadline.id,
          type: deadline.type,
          description: deadline.description,
          dueDate: deadline.dueDate,
          status: deadline.status,
        })),
      };
    });
  } catch {
    return [];
  }
}

export async function getRevenueAnalytics(userId: string, period?: string): Promise<RevenueAnalyticsData> {
  const range = getDateRange(period);

  if (!userId) {
    return emptyRevenueAnalytics(range.label);
  }

  try {
    const { properties, propertyIds } = await getUserProperties(userId);
    if (propertyIds.length === 0) {
      return emptyRevenueAnalytics(range.label);
    }

    const [bookings, snapshots] = await Promise.all([
      prisma.booking.findMany({
        where: {
          propertyId: { in: propertyIds },
          startDate: { gte: range.startDate, lte: range.endDate },
        },
        select: {
          propertyId: true,
          channel: true,
          startDate: true,
          totalAmount: true,
        },
        orderBy: { startDate: "asc" },
      }),
      prisma.revenueSnapshot.findMany({
        where: {
          propertyId: { in: propertyIds },
          period: { gte: range.months[0], lte: range.months[range.months.length - 1] },
        },
        select: {
          propertyId: true,
          period: true,
          totalRevenue: true,
        },
      }),
    ]);

    const bookingTotalsByProperty = new Map<string, { revenue: number; bookings: number }>();
    const bookingTotalsByChannel = new Map<string, { revenue: number; bookings: number }>();
    const bookingTotalsByMonth = new Map<string, { revenue: number; bookings: number }>();

    for (const booking of bookings) {
      const month = booking.startDate.slice(0, 7);
      accumulateMetric(bookingTotalsByProperty, booking.propertyId, booking.totalAmount);
      accumulateMetric(bookingTotalsByChannel, booking.channel, booking.totalAmount);
      accumulateMetric(bookingTotalsByMonth, month, booking.totalAmount);
    }

    const snapshotRevenueByProperty = new Map<string, number>();
    const snapshotRevenueByMonth = new Map<string, number>();

    for (const snapshot of snapshots) {
      snapshotRevenueByProperty.set(
        snapshot.propertyId,
        (snapshotRevenueByProperty.get(snapshot.propertyId) ?? 0) + snapshot.totalRevenue
      );
      snapshotRevenueByMonth.set(snapshot.period, (snapshotRevenueByMonth.get(snapshot.period) ?? 0) + snapshot.totalRevenue);
    }

    const revenueByProperty = properties.map((property) => ({
      propertyId: property.id,
      propertyName: property.name,
      revenue:
        snapshotRevenueByProperty.get(property.id) ??
        bookingTotalsByProperty.get(property.id)?.revenue ??
        0,
      bookings: bookingTotalsByProperty.get(property.id)?.bookings ?? 0,
    }));

    const revenueByChannel = Array.from(bookingTotalsByChannel.entries())
      .map(([channel, totals]) => ({
        channel,
        revenue: totals.revenue,
        bookings: totals.bookings,
      }))
      .sort((left, right) => right.revenue - left.revenue);

    const revenueByMonth = range.months.map((month) => ({
      month,
      revenue: snapshotRevenueByMonth.get(month) ?? bookingTotalsByMonth.get(month)?.revenue ?? 0,
      bookings: bookingTotalsByMonth.get(month)?.bookings ?? 0,
    }));

    return {
      period: range.label,
      totalRevenue: revenueByProperty.reduce((total, item) => total + item.revenue, 0),
      totalBookings: revenueByProperty.reduce((total, item) => total + item.bookings, 0),
      revenueByProperty: revenueByProperty.sort((left, right) => right.revenue - left.revenue),
      revenueByChannel,
      revenueByMonth,
    };
  } catch {
    return emptyRevenueAnalytics(range.label);
  }
}

export async function getCalendarEvents(
  userId: string,
  startDate: string,
  endDate: string
): Promise<CalendarEventItem[]> {
  if (!userId || !startDate || !endDate) {
    return [];
  }

  try {
    const { propertyIds, propertyMap } = await getUserProperties(userId);
    if (propertyIds.length === 0) {
      return [];
    }

    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T23:59:59.999`);

    const [bookings, blocks, cleaningTasks, maintenanceTickets] = await Promise.all([
      prisma.booking.findMany({
        where: {
          propertyId: { in: propertyIds },
          startDate: { lte: endDate },
          endDate: { gte: startDate },
        },
        include: { property: { select: { name: true } } },
        orderBy: { startDate: "asc" },
      }),
      prisma.calendarBlock.findMany({
        where: {
          propertyId: { in: propertyIds },
          startDate: { lte: endDate },
          endDate: { gte: startDate },
        },
        orderBy: { startDate: "asc" },
      }),
      prisma.cleaningTask.findMany({
        where: {
          property: { userId },
          scheduledAt: { gte: start, lte: end },
        },
        include: {
          property: { select: { name: true } },
        },
        orderBy: { scheduledAt: "asc" },
      }),
      prisma.maintenanceTicket.findMany({
        where: {
          propertyId: { in: propertyIds },
          scheduledFor: { gte: start, lte: end },
        },
        orderBy: { scheduledFor: "asc" },
      }),
    ]);

    const bookingEvents: CalendarEventItem[] = bookings.map((booking) => ({
      id: booking.id,
      propertyId: booking.propertyId,
      propertyName: booking.property.name,
      type: "booking",
      title: booking.guestName,
      startDate: booking.startDate,
      endDate: booking.endDate,
      status: booking.checkInStatus,
      channel: booking.channel,
      notes: booking.notes,
    }));

    const blockEvents: CalendarEventItem[] = blocks.map((block) => ({
      id: block.id,
      propertyId: block.propertyId,
      propertyName: propertyMap.get(block.propertyId)?.name ?? "Proprietà",
      type: "block",
      title: block.reason || "Blocco calendario",
      startDate: block.startDate,
      endDate: block.endDate,
      status: "blocked",
      channel: null,
      notes: block.notes,
    }));

    const cleaningEvents: CalendarEventItem[] = cleaningTasks.map((task) => ({
      id: task.id,
      propertyId: task.propertyId,
      propertyName: task.property.name,
      type: "cleaning",
      title: `Pulizia ${task.property.name}`,
      startDate: formatDateOnly(task.scheduledAt ?? new Date()),
      endDate: formatDateOnly(task.scheduledAt ?? new Date()),
      status: task.status,
      channel: null,
      notes: task.notes,
    }));

    const maintenanceEvents: CalendarEventItem[] = maintenanceTickets.map((ticket) => ({
      id: ticket.id,
      propertyId: ticket.propertyId,
      propertyName: propertyMap.get(ticket.propertyId)?.name ?? "Proprietà",
      type: "maintenance",
      title: ticket.title,
      startDate: formatDateOnly(ticket.scheduledFor ?? ticket.createdAt),
      endDate: formatDateOnly(ticket.scheduledFor ?? ticket.createdAt),
      status: ticket.status,
      channel: null,
      notes: ticket.description,
    }));

    return [...bookingEvents, ...blockEvents, ...cleaningEvents, ...maintenanceEvents].sort((left, right) =>
      left.startDate.localeCompare(right.startDate)
    );
  } catch {
    return [];
  }
}

export async function getCommunicationHistory(userId: string, limit = 20): Promise<CommunicationHistoryItem[]> {
  if (!userId) {
    return [];
  }

  try {
    const communications = await prisma.communicationLog.findMany({
      where: {
        booking: {
          property: { userId },
        },
      },
      include: {
        booking: {
          select: {
            id: true,
            guestName: true,
            propertyId: true,
            property: { select: { name: true } },
          },
        },
      },
      orderBy: [{ sentAt: "desc" }, { createdAt: "desc" }],
      take: clampNumber(limit, 1, 100),
    });

    return communications.map((communication) => ({
      id: communication.id,
      bookingId: communication.bookingId,
      propertyId: communication.booking.propertyId,
      propertyName: communication.booking.property.name,
      guestName: communication.booking.guestName,
      channel: communication.channel,
      direction: communication.direction,
      subject: communication.subject,
      body: communication.body,
      status: communication.status,
      note: communication.note,
      timestamp: communication.sentAt?.toISOString() ?? communication.timestamp ?? communication.createdAt.toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function getMaintenanceTickets(userId: string): Promise<MaintenanceTicketItem[]> {
  if (!userId) {
    return [];
  }

  try {
    const { propertyIds, propertyMap } = await getUserProperties(userId);
    if (propertyIds.length === 0) {
      return [];
    }

    const tickets = await prisma.maintenanceTicket.findMany({
      where: {
        propertyId: { in: propertyIds },
        status: { in: ["open", "assigned", "in_progress"] },
      },
      orderBy: [{ urgency: "desc" }, { createdAt: "desc" }],
      take: 100,
    });

    return tickets.map((ticket) => mapMaintenanceTicket(ticket, propertyMap));
  } catch {
    return [];
  }
}

export async function getReviewsSummary(userId: string): Promise<ReviewsSummaryData> {
  if (!userId) {
    return emptyReviewsSummary();
  }

  try {
    const { propertyIds, propertyMap } = await getUserProperties(userId);
    if (propertyIds.length === 0) {
      return emptyReviewsSummary();
    }

    const reviews = await prisma.guestReview.findMany({
      where: { propertyId: { in: propertyIds } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    const totalReviews = reviews.length;
    const averageRating = totalReviews > 0
      ? roundToTwo(reviews.reduce((total, review) => total + review.rating, 0) / totalReviews)
      : 0;
    const ratingBreakdown = reviews.reduce<Record<string, number>>((accumulator, review) => {
      const bucket = String(Math.round(review.rating));
      accumulator[bucket] = (accumulator[bucket] ?? 0) + 1;
      return accumulator;
    }, { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 });

    return {
      averageRating,
      totalReviews,
      ratingBreakdown,
      reviews: reviews.map((review) => ({
        id: review.id,
        propertyId: review.propertyId,
        propertyName: propertyMap.get(review.propertyId)?.name ?? "Proprietà",
        guestName: review.guestName,
        platform: review.platform,
        rating: review.rating,
        sentiment: review.sentiment,
        reviewText: review.reviewText,
        responseText: review.responseText,
        respondedAt: toIsoString(review.respondedAt),
        receivedAt: toIsoString(review.receivedAt),
        requestedAt: toIsoString(review.requestedAt),
      })),
    };
  } catch {
    return emptyReviewsSummary();
  }
}

export async function getInventoryStatus(userId: string): Promise<InventoryStatusData> {
  if (!userId) {
    return emptyInventoryStatus();
  }

  try {
    const { propertyIds, propertyMap } = await getUserProperties(userId);
    if (propertyIds.length === 0) {
      return emptyInventoryStatus();
    }

    const items = await prisma.inventoryItem.findMany({
      where: { propertyId: { in: propertyIds } },
      include: {
        logs: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
      },
      orderBy: { name: "asc" },
    });

    return {
      summary: {
        total: items.length,
        low: items.filter((item) => item.currentLevel === "low").length,
        out: items.filter((item) => item.currentLevel === "out").length,
      },
      items: items.map((item) => ({
        id: item.id,
        propertyId: item.propertyId,
        propertyName: propertyMap.get(item.propertyId)?.name ?? "Proprietà",
        name: item.name,
        category: item.category,
        unit: item.unit,
        currentLevel: item.currentLevel,
        reorderThreshold: item.reorderThreshold,
        costPerUnit: item.costPerUnit,
        preferredSupplier: item.preferredSupplier,
        lastUpdated: item.updatedAt.toISOString(),
        recentLogs: item.logs.map((log) => ({
          id: log.id,
          action: log.action,
          quantity: log.quantity,
          cost: log.cost,
          reportedBy: log.reportedBy,
          createdAt: log.createdAt.toISOString(),
        })),
      })),
    };
  } catch {
    return emptyInventoryStatus();
  }
}

export async function getTaxSummary(userId: string, period?: string): Promise<TaxSummaryData> {
  const range = getDateRange(period);

  if (!userId) {
    return emptyTaxSummary(range.label);
  }

  try {
    const records = await prisma.tassaDiSoggiorno.findMany({
      include: {
        booking: {
          include: {
            property: {
              select: {
                id: true,
                name: true,
                userId: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const scopedRecords = records.filter(
      (record) =>
        record.booking.property.userId === userId &&
        record.booking.startDate >= range.startDate &&
        record.booking.startDate <= range.endDate
    );

    const municipalities = uniqueStrings(scopedRecords.map((record) => record.municipality));
    const remittances = municipalities.length > 0
      ? await prisma.taxRemittanceReport.findMany({
          where: { municipality: { in: municipalities } },
          orderBy: { createdAt: "desc" },
          take: 24,
        })
      : [];

    const byPropertyMap = new Map<string, TaxSummaryData["byProperty"][number]>();

    for (const record of scopedRecords) {
      const existing = byPropertyMap.get(record.booking.property.id) ?? {
        propertyId: record.booking.property.id,
        propertyName: record.booking.property.name,
        municipality: record.municipality,
        totalTax: 0,
        collectedTax: 0,
        pendingTax: 0,
        remittedTax: 0,
        records: 0,
      };

      existing.totalTax += record.totalTax;
      existing.records += 1;

      if (record.status === "Da riscuotere") {
        existing.pendingTax += record.totalTax;
      }

      if (record.status === "Incassata") {
        existing.collectedTax += record.totalTax;
      }

      if (record.status === "Versata") {
        existing.collectedTax += record.totalTax;
        existing.remittedTax += record.totalTax;
      }

      byPropertyMap.set(record.booking.property.id, existing);
    }

    return {
      period: range.label,
      totalTax: scopedRecords.reduce((total, record) => total + record.totalTax, 0),
      collectedTax: scopedRecords
        .filter((record) => record.status === "Incassata" || record.status === "Versata")
        .reduce((total, record) => total + record.totalTax, 0),
      pendingTax: scopedRecords
        .filter((record) => record.status === "Da riscuotere")
        .reduce((total, record) => total + record.totalTax, 0),
      remittedTax: scopedRecords
        .filter((record) => record.status === "Versata")
        .reduce((total, record) => total + record.totalTax, 0),
      byProperty: Array.from(byPropertyMap.values()).sort((left, right) => right.totalTax - left.totalTax),
      records: scopedRecords.map((record) => ({
        id: record.id,
        bookingId: record.bookingId,
        propertyId: record.booking.property.id,
        propertyName: record.booking.property.name,
        municipality: record.municipality,
        totalTax: record.totalTax,
        status: record.status,
        totalGuests: record.totalGuests,
        nights: record.nights,
        collectedAt: toIsoString(record.collectedAt),
        remittedAt: toIsoString(record.remittedAt),
      })),
      remittances: remittances.map((report) => ({
        id: report.id,
        municipality: report.municipality,
        quarter: report.quarter,
        totalAmount: report.totalAmount,
        status: report.status,
        submittedAt: toIsoString(report.submittedAt),
      })),
    };
  } catch {
    return emptyTaxSummary(range.label);
  }
}

export async function getIstatReports(userId: string): Promise<IstatReportsData> {
  if (!userId) {
    return emptyIstatReports();
  }

  try {
    const { propertyIds, propertyMap } = await getUserProperties(userId);
    if (propertyIds.length === 0) {
      return emptyIstatReports();
    }

    const [reports, deadlines] = await Promise.all([
      prisma.istatReport.findMany({
        where: { propertyId: { in: propertyIds } },
        orderBy: [{ period: "desc" }, { updatedAt: "desc" }],
        take: 100,
      }),
      prisma.complianceDeadline.findMany({
        where: {
          propertyId: { in: propertyIds },
          type: "istat_monthly",
        },
        orderBy: { dueDate: "asc" },
      }),
    ]);

    const deadlinesByProperty = groupBy(deadlines, (deadline) => deadline.propertyId);

    return {
      summary: {
        totalReports: reports.length,
        pendingReports: reports.filter((report) => report.status === "draft" || report.status === "generated").length,
        submittedReports: reports.filter((report) => report.status === "submitted" || report.status === "confirmed").length,
        overdueDeadlines: deadlines.filter((deadline) => deadline.status === "overdue").length,
      },
      reports: reports.map((report) => {
        const deadline = (deadlinesByProperty.get(report.propertyId) ?? []).find(
          (entry) => entry.dueDate.startsWith(report.period) || entry.status !== "completed"
        );

        return {
          id: report.id,
          propertyId: report.propertyId,
          propertyName: propertyMap.get(report.propertyId)?.name ?? "Proprietà",
          period: report.period,
          totalArrivals: report.totalArrivals,
          totalDepartures: report.totalDepartures,
          totalNights: report.totalNights,
          italianGuests: report.italianGuests,
          foreignGuests: report.foreignGuests,
          status: report.status,
          submittedAt: toIsoString(report.submittedAt),
          deadline: deadline
            ? {
                id: deadline.id,
                dueDate: deadline.dueDate,
                status: deadline.status,
                description: deadline.description,
              }
            : null,
        };
      }),
    };
  } catch {
    return emptyIstatReports();
  }
}

function emptyDashboardOverview(): DashboardOverviewData {
  return {
    stats: {
      totalProperties: 0,
      activeBookings: 0,
      upcomingCheckIns: 0,
      revenueThisMonth: 0,
      pendingCompliance: 0,
      unreadNotifications: 0,
      avgOccupancy: 0,
      pendingCleanings: 0,
      openMaintenance: 0,
      upcomingDeadlines: 0,
      totalRevenue: 0,
    },
    recentBookings: [],
    upcomingCleanings: [],
    urgentMaintenance: [],
    properties: [],
    unreadNotificationsList: [],
  };
}

function emptyPaginatedBookings(page = 1, pageSize = 20): PaginatedBookingsResult {
  return {
    items: [],
    pagination: {
      page,
      pageSize,
      total: 0,
      totalPages: 0,
    },
  };
}

function emptyRevenueAnalytics(period: string): RevenueAnalyticsData {
  return {
    period,
    totalRevenue: 0,
    totalBookings: 0,
    revenueByProperty: [],
    revenueByChannel: [],
    revenueByMonth: [],
  };
}

function emptyReviewsSummary(): ReviewsSummaryData {
  return {
    averageRating: 0,
    totalReviews: 0,
    ratingBreakdown: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
    reviews: [],
  };
}

function emptyInventoryStatus(): InventoryStatusData {
  return {
    summary: {
      total: 0,
      low: 0,
      out: 0,
    },
    items: [],
  };
}

function emptyTaxSummary(period: string): TaxSummaryData {
  return {
    period,
    totalTax: 0,
    collectedTax: 0,
    pendingTax: 0,
    remittedTax: 0,
    byProperty: [],
    records: [],
    remittances: [],
  };
}

function emptyIstatReports(): IstatReportsData {
  return {
    summary: {
      totalReports: 0,
      pendingReports: 0,
      submittedReports: 0,
      overdueDeadlines: 0,
    },
    reports: [],
  };
}

async function getUserProperties(userId: string) {
  const properties = await prisma.property.findMany({
    where: { userId },
    select: {
      id: true,
      name: true,
      city: true,
      province: true,
      status: true,
      nightlyRate: true,
      occupancyRate: true,
      monthlyRevenue: true,
      channels: true,
    },
    orderBy: { name: "asc" },
  });

  return {
    properties,
    propertyIds: properties.map((property) => property.id),
    propertyMap: new Map(properties.map((property) => [property.id, property])),
  };
}

function mapOverviewProperty(property: PropertyLookup): DashboardOverviewProperty {
  return {
    id: property.id,
    name: property.name,
    city: property.city,
    province: property.province,
    status: property.status,
    nightlyRate: property.nightlyRate,
    occupancyRate: property.occupancyRate,
    monthlyRevenue: property.monthlyRevenue,
  };
}

function mapBooking(booking: BookingRecord): DashboardBooking {
  return {
    id: booking.id,
    propertyId: booking.propertyId,
    propertyName: booking.property?.name ?? "Proprietà",
    guestName: booking.guestName,
    guestEmail: booking.guestEmail,
    guestPhone: booking.guestPhone,
    startDate: booking.startDate,
    endDate: booking.endDate,
    channel: booking.channel,
    checkInTime: booking.checkInTime,
    checkoutTime: booking.checkoutTime,
    checkInStatus: booking.checkInStatus,
    documents: booking.documents,
    alloggiatiStatus: booking.alloggiatiFiling?.status ?? "Da inviare",
    totalAmount: booking.totalAmount,
    guests: booking.guests,
    taxStatus: booking.tassaRecord?.status ?? "Da riscuotere",
    taxAmount: booking.tassaRecord?.totalTax ?? 0,
    documentCount: booking.guestDocuments?.length ?? 0,
  };
}

function mapCleaningTask(task: {
  id: string;
  propertyId: string;
  property: { name: string };
  cleanerId: string | null;
  cleaner: {
    phone: string;
    user: { name: string | null; email: string };
  } | null;
  scheduledAt: Date | null;
  status: string;
  checkoutTime: string;
  notes: string;
  checklist: string;
}): CleaningScheduleItem {
  return {
    id: task.id,
    propertyId: task.propertyId,
    propertyName: task.property.name,
    cleanerId: task.cleanerId,
    cleanerName: task.cleaner?.user.name ?? null,
    cleanerPhone: task.cleaner?.phone ?? null,
    cleanerEmail: task.cleaner?.user.email ?? null,
    scheduledAt: toIsoString(task.scheduledAt),
    status: task.status,
    checkoutTime: task.checkoutTime,
    notes: task.notes,
    checklist: parseChecklist(task.checklist),
  };
}

function mapMaintenanceTicket(
  ticket: {
    id: string;
    propertyId: string;
    category: string;
    urgency: string;
    title: string;
    description: string;
    status: string;
    estimatedCost: number | null;
    actualCost: number | null;
    scheduledFor: Date | null;
    resolvedAt: Date | null;
    createdAt: Date;
  },
  propertyMap: Map<string, PropertyLookup>
): MaintenanceTicketItem {
  return {
    id: ticket.id,
    propertyId: ticket.propertyId,
    propertyName: propertyMap.get(ticket.propertyId)?.name ?? "Proprietà",
    category: ticket.category,
    urgency: ticket.urgency,
    title: ticket.title,
    description: ticket.description,
    status: ticket.status,
    estimatedCost: ticket.estimatedCost,
    actualCost: ticket.actualCost,
    scheduledFor: toIsoString(ticket.scheduledFor),
    resolvedAt: toIsoString(ticket.resolvedAt),
    createdAt: ticket.createdAt.toISOString(),
  };
}

function mapNotification(notification: {
  id: string;
  type: string;
  title: string;
  body: string;
  priority: string;
  actionUrl: string | null;
  createdAt: Date;
}): DashboardNotification {
  return {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    body: notification.body,
    priority: notification.priority,
    actionUrl: notification.actionUrl,
    createdAt: notification.createdAt.toISOString(),
  };
}

function parseChecklist(raw: string): CleaningChecklistEntry[] {
  const parsed = safeParseJson<unknown[]>(raw, []);
  return parsed.flatMap((item) => {
    if (typeof item === "string") {
      return [{ label: item, completed: false }];
    }

    if (item && typeof item === "object") {
      const candidate = item as { label?: unknown; completed?: unknown; task?: unknown; title?: unknown };
      const label = typeof candidate.label === "string"
        ? candidate.label
        : typeof candidate.task === "string"
          ? candidate.task
          : typeof candidate.title === "string"
            ? candidate.title
            : null;

      if (!label) {
        return [];
      }

      return [{ label, completed: candidate.completed === true }];
    }

    return [];
  });
}

function parsePropertyChannels(raw: string): string[] {
  const parsed = safeParseJson<unknown[]>(raw, []);
  return uniqueStrings(
    parsed.flatMap((item) => {
      if (typeof item === "string") {
        return [item];
      }

      if (item && typeof item === "object") {
        const candidate = item as { name?: unknown; active?: unknown };
        if (typeof candidate.name === "string" && candidate.active !== false) {
          return [candidate.name];
        }
      }

      return [];
    })
  );
}

function safeParseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function summarizeDocumentStatus(statuses: string[]): string {
  if (statuses.length === 0) {
    return "Nessun documento";
  }

  if (statuses.some((status) => status === "rejected")) {
    return "Da correggere";
  }

  if (statuses.every((status) => status === "verified")) {
    return "Verificati";
  }

  if (statuses.some((status) => status === "verified")) {
    return "Parzialmente verificati";
  }

  return "In verifica";
}

function uniqueDocuments(documents: GuestDocumentSummary[]): GuestDocumentSummary[] {
  const seen = new Set<string>();
  return documents.filter((document) => {
    if (seen.has(document.id)) {
      return false;
    }

    seen.add(document.id);
    return true;
  });
}

function uniqueStrings(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean)));
}

function maxDate(current: string | null, candidate: string): string {
  if (!current || candidate > current) {
    return candidate;
  }

  return current;
}

function minDate(current: string | null, candidate: string): string {
  if (!current || candidate < current) {
    return candidate;
  }

  return current;
}

function groupBy<T, K>(values: T[], getKey: (value: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>();

  for (const value of values) {
    const key = getKey(value);
    const current = map.get(key) ?? [];
    current.push(value);
    map.set(key, current);
  }

  return map;
}

function accumulateMetric(map: Map<string, { revenue: number; bookings: number }>, key: string, amount: number) {
  const current = map.get(key) ?? { revenue: 0, bookings: 0 };
  current.revenue += amount;
  current.bookings += 1;
  map.set(key, current);
}

function getDateRange(period?: string) {
  if (period && /^\d{4}-\d{2}$/.test(period)) {
    const [year, month] = period.split("-").map(Number);
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0);
    return {
      label: period,
      startDate: formatDateOnly(start),
      endDate: formatDateOnly(end),
      months: [period],
    };
  }

  if (period && /^\d{4}$/.test(period)) {
    const year = Number(period);
    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31);
    return {
      label: period,
      startDate: formatDateOnly(start),
      endDate: formatDateOnly(end),
      months: buildMonthRange(start, end),
    };
  }

  const end = new Date();
  const start = new Date(end.getFullYear(), end.getMonth() - 5, 1);
  return {
    label: `${formatMonth(start)}-${formatMonth(end)}`,
    startDate: formatDateOnly(start),
    endDate: formatDateOnly(new Date(end.getFullYear(), end.getMonth() + 1, 0)),
    months: buildMonthRange(start, end),
  };
}

function buildMonthRange(start: Date, end: Date): string[] {
  const months: string[] = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const last = new Date(end.getFullYear(), end.getMonth(), 1);

  while (cursor <= last) {
    months.push(formatMonth(cursor));
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return months;
}

function formatMonth(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatDateOnly(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function toIsoString(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

function getToday(): string {
  return formatDateOnly(new Date());
}

function getCurrentPeriod(): string {
  return formatMonth(new Date());
}

function endOfMonth(period: string): string {
  const [year, month] = period.split("-").map(Number);
  return formatDateOnly(new Date(year, month, 0));
}

function addDays(dateString: string, days: number): string {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return formatDateOnly(date);
}

function roundToTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
