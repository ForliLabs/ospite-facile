import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const propertyId = searchParams.get("propertyId");
    const period = searchParams.get("period");

    const where: Record<string, string> = {};
    if (propertyId) where.propertyId = propertyId;
    if (period) where.period = period;

    const snapshots = await prisma.revenueSnapshot.findMany({
      where,
      orderBy: { period: "desc" },
    });

    return Response.json(snapshots);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();

    if (!data.propertyId || !data.period) {
      return Response.json({ error: "propertyId e period sono obbligatori" }, { status: 400 });
    }

    const snapshot = await prisma.revenueSnapshot.upsert({
      where: {
        propertyId_period: {
          propertyId: data.propertyId,
          period: data.period,
        },
      },
      update: {
        totalRevenue: data.totalRevenue ?? 0,
        otaCommissions: data.otaCommissions ?? 0,
        cleaningCosts: data.cleaningCosts ?? 0,
        maintenanceCosts: data.maintenanceCosts ?? 0,
        supplyCosts: data.supplyCosts ?? 0,
        taxCollected: data.taxCollected ?? 0,
        netRevenue: data.netRevenue ?? 0,
        occupancyRate: data.occupancyRate ?? 0,
        adr: data.adr ?? 0,
        revpar: data.revpar ?? 0,
        totalNights: data.totalNights ?? 0,
        bookedNights: data.bookedNights ?? 0,
        bookingsByChannel: JSON.stringify(data.bookingsByChannel ?? {}),
      },
      create: {
        propertyId: data.propertyId,
        period: data.period,
        totalRevenue: data.totalRevenue ?? 0,
        otaCommissions: data.otaCommissions ?? 0,
        cleaningCosts: data.cleaningCosts ?? 0,
        maintenanceCosts: data.maintenanceCosts ?? 0,
        supplyCosts: data.supplyCosts ?? 0,
        taxCollected: data.taxCollected ?? 0,
        netRevenue: data.netRevenue ?? 0,
        occupancyRate: data.occupancyRate ?? 0,
        adr: data.adr ?? 0,
        revpar: data.revpar ?? 0,
        totalNights: data.totalNights ?? 0,
        bookedNights: data.bookedNights ?? 0,
        bookingsByChannel: JSON.stringify(data.bookingsByChannel ?? {}),
      },
    });

    return Response.json(snapshot);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
