import { prisma } from "@/lib/prisma";
import { generateComplianceDeadlines } from "@/lib/istat-reporting";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const propertyId = searchParams.get("propertyId");

    const where = propertyId ? { propertyId } : {};

    const reports = await prisma.istatReport.findMany({
      where,
      orderBy: { period: "desc" },
    });

    const benchmarks = await prisma.istatBenchmark.findMany({
      orderBy: { period: "desc" },
      take: 12,
    });

    const deadlines = await prisma.complianceDeadline.findMany({
      where: propertyId ? { propertyId } : {},
      orderBy: { dueDate: "asc" },
    });

    return Response.json({ reports, benchmarks, deadlines });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { action, ...data } = await request.json();

    if (action === "generate_report") {
      const report = await prisma.istatReport.upsert({
        where: {
          propertyId_period: {
            propertyId: data.propertyId,
            period: data.period,
          },
        },
        update: {
          totalArrivals: data.totalArrivals ?? 0,
          totalDepartures: data.totalDepartures ?? 0,
          totalNights: data.totalNights ?? 0,
          italianGuests: data.italianGuests ?? 0,
          foreignGuests: data.foreignGuests ?? 0,
          nationalityBreakdown: JSON.stringify(data.nationalityBreakdown ?? {}),
          accommodationType: data.accommodationType ?? "appartamento",
          formC59Data: JSON.stringify(data.formC59Data ?? {}),
          status: "generated",
        },
        create: {
          propertyId: data.propertyId,
          period: data.period,
          totalArrivals: data.totalArrivals ?? 0,
          totalDepartures: data.totalDepartures ?? 0,
          totalNights: data.totalNights ?? 0,
          italianGuests: data.italianGuests ?? 0,
          foreignGuests: data.foreignGuests ?? 0,
          nationalityBreakdown: JSON.stringify(data.nationalityBreakdown ?? {}),
          accommodationType: data.accommodationType ?? "appartamento",
          formC59Data: JSON.stringify(data.formC59Data ?? {}),
          status: "generated",
        },
      });
      return Response.json(report);
    }

    if (action === "submit_report") {
      const report = await prisma.istatReport.update({
        where: { id: data.reportId },
        data: { status: "submitted", submittedAt: new Date() },
      });
      return Response.json(report);
    }

    if (action === "generate_deadlines") {
      const deadlines = generateComplianceDeadlines(data.propertyId);

      const created = await Promise.all(
        deadlines.map((d) =>
          prisma.complianceDeadline.create({
            data: {
              propertyId: d.propertyId,
              type: d.type,
              description: d.description,
              dueDate: d.dueDate,
              status: d.status,
            },
          })
        )
      );

      return Response.json(created);
    }

    if (action === "complete_deadline") {
      const deadline = await prisma.complianceDeadline.update({
        where: { id: data.deadlineId },
        data: { status: "completed", completedAt: new Date() },
      });
      return Response.json(deadline);
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
