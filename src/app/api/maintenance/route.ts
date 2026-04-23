import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const propertyId = searchParams.get("propertyId");
    const status = searchParams.get("status");

    const where: Record<string, string> = {};
    if (propertyId) where.propertyId = propertyId;
    if (status) where.status = status;

    const tickets = await prisma.maintenanceTicket.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    const vendors = await prisma.maintenanceVendor.findMany({
      orderBy: { name: "asc" },
    });

    const preventive = await prisma.preventiveMaintenance.findMany({
      orderBy: { nextDueAt: "asc" },
    });

    return Response.json({ tickets, vendors, preventive });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { action, ...data } = await request.json();

    if (action === "create_ticket") {
      const ticket = await prisma.maintenanceTicket.create({
        data: {
          propertyId: data.propertyId,
          reporterId: data.reporterId,
          category: data.category ?? "general",
          urgency: data.urgency ?? "normal",
          title: data.title,
          description: data.description ?? "",
          photos: JSON.stringify(data.photos ?? []),
        },
      });
      return Response.json(ticket);
    }

    if (action === "update_ticket") {
      const ticket = await prisma.maintenanceTicket.update({
        where: { id: data.ticketId },
        data: {
          status: data.status,
          vendorId: data.vendorId,
          estimatedCost: data.estimatedCost,
          actualCost: data.actualCost,
          notes: data.notes,
          resolvedAt: data.status === "resolved" ? new Date() : undefined,
        },
      });
      return Response.json(ticket);
    }

    if (action === "create_vendor") {
      const vendor = await prisma.maintenanceVendor.create({
        data: {
          name: data.name,
          specialty: data.specialty ?? "",
          phone: data.phone ?? "",
          email: data.email ?? "",
        },
      });
      return Response.json(vendor);
    }

    if (action === "create_preventive") {
      const schedule = await prisma.preventiveMaintenance.create({
        data: {
          propertyId: data.propertyId,
          taskName: data.taskName,
          category: data.category ?? "general",
          intervalDays: data.intervalDays ?? 90,
          nextDueAt: data.nextDueAt ? new Date(data.nextDueAt) : undefined,
          notes: data.notes ?? "",
        },
      });
      return Response.json(schedule);
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
