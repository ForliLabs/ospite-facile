// Feature 32: Live Data Hydration Layer
// Replaces hardcoded sample data with real Prisma queries for dashboard pages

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

export async function getDashboardOverview(userId: string) {
  try {
    const [
      properties,
      bookings,
      cleaningTasks,
      maintenanceTickets,
      complianceDeadlines,
    ] = await Promise.all([
      prisma.property.findMany({
        where: { userId },
        select: {
          id: true, name: true, status: true,
          nightlyRate: true, occupancyRate: true, monthlyRevenue: true,
        },
      }),
      prisma.booking.findMany({
        where: { property: { userId } },
        orderBy: { startDate: "desc" },
        take: 20,
      }),
      prisma.cleaningTask.findMany({
        where: {
          property: { userId },
          status: { in: ["pending", "notified", "in_progress"] },
        },
        orderBy: { scheduledAt: "asc" },
        take: 10,
      }),
      prisma.maintenanceTicket.findMany({
        where: {
          propertyId: { in: (await prisma.property.findMany({ where: { userId }, select: { id: true } })).map(p => p.id) },
          status: { in: ["open", "assigned", "in_progress"] },
        },
        take: 10,
      }),
      prisma.complianceDeadline.findMany({
        where: {
          propertyId: { in: (await prisma.property.findMany({ where: { userId }, select: { id: true } })).map(p => p.id) },
          status: { in: ["pending", "overdue"] },
        },
        orderBy: { dueDate: "asc" },
        take: 10,
      }),
    ]);

    const totalRevenue = properties.reduce((sum, p) => sum + p.monthlyRevenue, 0);
    const avgOccupancy = properties.length > 0
      ? properties.reduce((sum, p) => sum + p.occupancyRate, 0) / properties.length
      : 0;

    const today = new Date().toISOString().split("T")[0];
    const activeBookings = bookings.filter(b => b.startDate <= today && b.endDate >= today);

    return {
      stats: {
        totalProperties: properties.length,
        totalRevenue,
        avgOccupancy: Math.round(avgOccupancy),
        activeBookings: activeBookings.length,
        pendingCleanings: cleaningTasks.length,
        openMaintenance: maintenanceTickets.length,
        upcomingDeadlines: complianceDeadlines.length,
      },
      recentBookings: bookings.slice(0, 5),
      upcomingCleanings: cleaningTasks.slice(0, 5),
      urgentMaintenance: maintenanceTickets.filter(t => t.urgency === "emergency" || t.urgency === "high"),
      properties,
    };
  } catch {
    return {
      stats: {
        totalProperties: 0,
        totalRevenue: 0,
        avgOccupancy: 0,
        activeBookings: 0,
        pendingCleanings: 0,
        openMaintenance: 0,
        upcomingDeadlines: 0,
      },
      recentBookings: [],
      upcomingCleanings: [],
      urgentMaintenance: [],
      properties: [],
    };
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
